using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

public sealed class PagoDesveladaService : IPagoDesveladaService
{
    private const string EstadoPendiente = "Pendiente";
    private const string EstadoConfirmada = "Confirmada";

    private readonly RafitasGamesDbContext _context;

    public PagoDesveladaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<RegistrarPagoDesveladaRespuestaDto> RegistrarPagoAsync(
        int claveDesvelada,
        RegistrarPagoDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarConTransaccionAsync(
                claveDesvelada,
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new DesveladaConflictoException(
                "Otra operación modificó los datos. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new DesveladaConflictoException(
                "Conflicto de concurrencia al registrar el pago.");
        }
    }

    private async Task<RegistrarPagoDesveladaRespuestaDto> RegistrarConTransaccionAsync(
        int claveDesvelada,
        RegistrarPagoDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        if (claveDesvelada <= 0)
            throw new ArgumentException("Desvelada inválida.");

        if (solicitud.Monto <= 0 || decimal.Round(solicitud.Monto, 2) != solicitud.Monto)
            throw new ArgumentException(
                "El monto debe ser mayor a cero y tener máximo dos decimales.");

        // PENDIENTE: confirmar con el Documento Maestro los valores exactos del método de pago.
        if (solicitud.MetodoPago is not ("Efectivo" or "Transferencia"))
            throw new ArgumentException("Método de pago inválido.");

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // Igual que RegistroSesionService: se exige exactamente una jornada abierta.
        var jornadasAbiertas = await _context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .Select(j => j.ClaveJornada)
            .Take(2)
            .ToListAsync(cancellationToken);

        if (jornadasAbiertas.Count != 1)
        {
            throw new DesveladaConflictoException(
                jornadasAbiertas.Count == 0
                    ? "No existe una jornada abierta."
                    : "Existen varias jornadas abiertas.");
        }

        var desvelada = await _context.Desveladas
            .FirstOrDefaultAsync(
                d => d.ClaveDesvelada == claveDesvelada && !d.Eliminado,
                cancellationToken);

        if (desvelada is null)
            throw new KeyNotFoundException("Desvelada no encontrada.");

        if (desvelada.EstadoDesvelada is not (EstadoPendiente or EstadoConfirmada))
            throw new DesveladaConflictoException(
                $"La desvelada está en estado '{desvelada.EstadoDesvelada}' y ya no admite pagos.");

        var total = await _context.DetallesDesvelada
            .AsNoTracking()
            .Where(x => x.ClaveDesvelada == claveDesvelada && !x.Eliminado)
            .SumAsync(x => x.CantidadPersonas * x.PrecioPorPersonaAplicado, cancellationToken);

        if (total <= 0)
            throw new DesveladaConflictoException(
                "La desvelada no tiene consolas registradas.");

        // PENDIENTE DE DECIDIR CON EL GRUPO: por ahora cuentan todos los pagos,
        // incluidas las transferencias aún sin verificar por el Dueño.
        var pagadoAntes = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.ClaveDesvelada == claveDesvelada && !p.Eliminado)
            .SumAsync(p => p.MontoPagado, cancellationToken);

        var saldoAntes = total - pagadoAntes;

        if (saldoAntes <= 0)
            throw new DesveladaConflictoException(
                "La desvelada ya está pagada por completo.");

        if (solicitud.Monto > saldoAntes)
            throw new DesveladaConflictoException(
                "El pago excede el saldo pendiente (" +
                saldoAntes.ToString("0.00", CultureInfo.InvariantCulture) + ").");

        var anticipoMinimo = Math.Ceiling(
            total * CotizacionDesveladaService.PorcentajeAnticipo);

        var pago = new Pago
        {
            ClaveJornada = jornadasAbiertas[0],
            ClaveSesionJuego = null,
            ClaveDesvelada = claveDesvelada,
            MontoPagado = solicitud.Monto,
            MetodoPago = solicitud.MetodoPago,
            // PENDIENTE: confirmar el texto del estado de verificación.
            EstadoVerificacionTransferencia =
                solicitud.MetodoPago == "Transferencia" ? "Pendiente" : null,
            FechaHoraPago = DateTime.UtcNow,
            Eliminado = false
        };

        _context.Pagos.Add(pago);

        var pagadoDespues = pagadoAntes + solicitud.Monto;
        var anticipoCubierto = pagadoDespues >= anticipoMinimo;
        var confirmadaAhora = false;

        if (anticipoCubierto && desvelada.EstadoDesvelada == EstadoPendiente)
        {
            desvelada.EstadoDesvelada = EstadoConfirmada;
            confirmadaAhora = true;
        }

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return new RegistrarPagoDesveladaRespuestaDto(
            pago.ClavePago,
            desvelada.ClaveDesvelada,
            desvelada.EstadoDesvelada,
            total,
            anticipoMinimo,
            pagadoDespues,
            total - pagadoDespues,
            anticipoCubierto,
            confirmadaAhora);
    }
}