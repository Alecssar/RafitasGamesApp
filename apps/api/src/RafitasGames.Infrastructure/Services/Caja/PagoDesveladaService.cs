using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Exceptions;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Caja;

public sealed class PagoDesveladaService : IPagoDesveladaService
{
    // Anticipo mínimo: 30 % del total, redondeado hacia arriba.
    private const decimal PorcentajeAnticipoMinimo = 0.30m;
    private const string EstadoTransferenciaPendiente = "Pendiente";

    private readonly RafitasGamesDbContext _context;

    public PagoDesveladaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    private sealed record DatosDesvelada(
        Desvelada Desvelada,
        int NumeroPersonas,
        decimal Total,
        decimal Pagado)
    {
        public decimal Saldo => Math.Max(0m, Total - Pagado);
        public decimal AnticipoMinimo =>
            Math.Ceiling(Total * PorcentajeAnticipoMinimo);
    }

    public async Task<ResumenPagoDesveladaDto> ObtenerResumenAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default)
    {
        var datos = await CargarDesveladaAsync(
            claveDesvelada,
            cancellationToken);

        return new ResumenPagoDesveladaDto(
            datos.Desvelada.ClaveDesvelada,
            datos.Desvelada.NombreCliente,
            datos.NumeroPersonas,
            datos.Total,
            datos.Pagado,
            datos.Saldo,
            datos.AnticipoMinimo,
            datos.Pagado > 0 ? "PagoRestante" : "PagoInicial");
    }

    public async Task<PagoRegistradoDto> RegistrarPagoAsync(
        int claveDesvelada,
        RegistrarPagoSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarPagoConTransaccionAsync(
                claveDesvelada,
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new JornadaConflictoException(
                "Otra operación registró un pago al mismo tiempo. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new JornadaConflictoException(
                "Conflicto al registrar el pago. Intenta nuevamente.");
        }
    }

    private async Task<PagoRegistradoDto> RegistrarPagoConTransaccionAsync(
        int claveDesvelada,
        RegistrarPagoSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        // 1. Validar los datos que envía la app.
        if (solicitud.MontoRecibido <= 0)
        {
            throw new ArgumentException(
                "El monto recibido debe ser mayor a cero.");
        }

        var metodo = NormalizarMetodo(solicitud.MetodoPago);

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 2. Debe existir una jornada abierta.
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta. Abre la jornada antes de cobrar.");

        // 3. Consultar la desvelada, su total y lo ya pagado.
        var datos = await CargarDesveladaAsync(
            claveDesvelada,
            cancellationToken);

        if (datos.Total <= 0)
        {
            throw new JornadaConflictoException(
                "La desvelada no tiene consolas registradas para cobrar.");
        }

        if (datos.Saldo <= 0)
        {
            throw new JornadaConflictoException(
                "La desvelada ya está completamente pagada.");
        }

        if (solicitud.MontoRecibido > datos.Saldo)
        {
            throw new ArgumentException(
                $"El monto es mayor al saldo (${datos.Saldo:N2}).");
        }

        // 4. Decidir el tipo de pago y validar el anticipo mínimo.
        string tipoPago;

        if (datos.Pagado > 0)
        {
            tipoPago = "PagoRestante";
        }
        else if (solicitud.MontoRecibido >= datos.Total)
        {
            tipoPago = "PagoCompleto";
        }
        else
        {
            if (solicitud.MontoRecibido < datos.AnticipoMinimo)
            {
                throw new ArgumentException(
                    $"El anticipo mínimo es ${datos.AnticipoMinimo:N2} (30 % del total).");
            }

            tipoPago = "Anticipo";
        }

        // 5. Guardar el pago (fecha y hora automáticas).
        // La transferencia queda pendiente: solo el Dueño la verifica.
        var pago = new Pago
        {
            ClaveJornada = jornada.ClaveJornada,
            ClaveSesionJuego = null,
            ClaveDesvelada = datos.Desvelada.ClaveDesvelada,
            MontoPagado = solicitud.MontoRecibido,
            MetodoPago = metodo,
            EstadoVerificacionTransferencia =
                metodo == CajaCalculos.MetodoTransferencia
                    ? EstadoTransferenciaPendiente
                    : null,
            FechaHoraPago = DateTime.UtcNow,
            Eliminado = false
        };

        _context.Pagos.Add(pago);
        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        var pagadoNuevo = datos.Pagado + pago.MontoPagado;

        return new PagoRegistradoDto(
            pago.ClavePago,
            datos.Desvelada.ClaveDesvelada,
            tipoPago,
            pago.MontoPagado,
            pago.MetodoPago,
            pago.EstadoVerificacionTransferencia,
            pago.FechaHoraPago,
            datos.Total,
            pagadoNuevo,
            Math.Max(0m, datos.Total - pagadoNuevo));
    }

    private async Task<DatosDesvelada> CargarDesveladaAsync(
        int claveDesvelada,
        CancellationToken cancellationToken)
    {
        if (claveDesvelada <= 0)
        {
            throw new ArgumentException("Clave de desvelada inválida.");
        }

        var desvelada = await _context.Desveladas
            .AsNoTracking()
            .FirstOrDefaultAsync(
                d => d.ClaveDesvelada == claveDesvelada && !d.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Desvelada no encontrada.");

        var detalles = await _context.DetallesDesvelada
            .AsNoTracking()
            .Where(x => x.ClaveDesvelada == claveDesvelada && !x.Eliminado)
            .Select(x => new { x.CantidadPersonas, x.PrecioPorPersonaAplicado })
            .ToListAsync(cancellationToken);

        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.ClaveDesvelada == claveDesvelada && !p.Eliminado)
            .Select(p => p.MontoPagado)
            .ToListAsync(cancellationToken);

        return new DatosDesvelada(
            desvelada,
            detalles.Sum(x => x.CantidadPersonas),
            detalles.Sum(x => x.CantidadPersonas * x.PrecioPorPersonaAplicado),
            pagos.Sum());
    }

    private static string NormalizarMetodo(string? metodo)
    {
        var valor = metodo?.Trim() ?? string.Empty;

        if (string.Equals(valor, CajaCalculos.MetodoEfectivo,
                StringComparison.OrdinalIgnoreCase))
        {
            return CajaCalculos.MetodoEfectivo;
        }

        if (string.Equals(valor, CajaCalculos.MetodoTransferencia,
                StringComparison.OrdinalIgnoreCase))
        {
            return CajaCalculos.MetodoTransferencia;
        }

        throw new ArgumentException(
            "El método de pago debe ser Efectivo o Transferencia.");
    }
}
