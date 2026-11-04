
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class RegistroSesionService : IRegistroSesionService
{
    private readonly RafitasGamesDbContext _context;
    private readonly ICotizacionSesionService _cotizacionService;

    public RegistroSesionService(
        RafitasGamesDbContext context,
        ICotizacionSesionService cotizacionService)
    {
        _context = context;
        _cotizacionService = cotizacionService;
    }

    public async Task<RegistrarSesionRespuestaDto> RegistrarAsync(
        RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarConTransaccionAsync(
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new CotizacionConflictoException(
                "Otra operación modificó la consola. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia al registrar la sesión.");
        }
    }

    private async Task<RegistrarSesionRespuestaDto> RegistrarConTransaccionAsync(
        RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 1. Consultar las jornadas abiertas.
        var jornadasAbiertas = await _context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .Select(j => j.ClaveJornada)
            .Take(2)
            .ToListAsync(cancellationToken);

        // 2. Exigir exactamente una jornada abierta.
        if (jornadasAbiertas.Count != 1)
        {
            throw new CotizacionConflictoException(
                jornadasAbiertas.Count == 0
                    ? "No existe una jornada abierta."
                    : "Existen varias jornadas abiertas.");
        }

        // 3. Bloquear y consultar la consola.
        var consola = await _context.Consolas
            .FromSqlInterpolated($"""
                SELECT * FROM "Consola"
                WHERE "ClaveConsola" = {solicitud.ClaveConsola}
                FOR UPDATE
                """)
            .SingleOrDefaultAsync(cancellationToken);

        if (consola is null || consola.Eliminado)
        {
            throw new KeyNotFoundException("Consola no encontrada.");
        }

        // 4. Validar la desvelada cuando la sesión proviene de una.
        if (solicitud.ClaveDesvelada.HasValue)
        {
            if (solicitud.ClaveDesvelada.Value <= 0)
            {
                throw new ArgumentException("Clave de desvelada inválida.");
            }

            var desvelada = await _context.Desveladas
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    d => d.ClaveDesvelada == solicitud.ClaveDesvelada.Value
                         && !d.Eliminado,
                    cancellationToken);

            if (desvelada is null)
            {
                throw new KeyNotFoundException(
                    "No se encontró la desvelada indicada.");
            }

            if (desvelada.EstadoDesvelada != "Confirmada")
            {
                throw new CotizacionConflictoException(
                    "No se puede iniciar la sesión porque la desvelada no está confirmada.");
            }

            var consolaPerteneceADesvelada =
                await _context.DetallesDesvelada
                    .AsNoTracking()
                    .AnyAsync(
                        d => d.ClaveDesvelada == solicitud.ClaveDesvelada.Value
                             && d.ClaveConsola == consola.ClaveConsola
                             && !d.Eliminado,
                        cancellationToken);

            if (!consolaPerteneceADesvelada)
            {
                throw new CotizacionConflictoException(
                    "La consola seleccionada no pertenece a esta desvelada.");
            }
        }

        // 5. Comprobar que la consola esté disponible.
        var estado = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e =>
                e.ClaveEstadoConsola == consola.ClaveEstadoConsola &&
                !e.Eliminado)
            .Select(e => e.Nombre)
            .SingleOrDefaultAsync(cancellationToken);

        if (estado != "Disponible")
        {
            throw new CotizacionConflictoException(
                "La consola no está disponible.");
        }

        // 6. Recalcular la cotización con datos de PostgreSQL.
        var cotizacion = await _cotizacionService.CotizarAsync(
            new CotizarSesionSolicitudDto(
                solicitud.ClaveConsola,
                solicitud.Modalidad,
                solicitud.CantidadControles,
                solicitud.DuracionMinutos,
                solicitud.ClavePromocion
            ),
            cancellationToken
        );

        int? clavePrecioControlExtra = null;
        decimal? precioControlExtraUnitario = null;

        if (cotizacion.ControlesExtra > 0)
        {
            var ahora = DateTime.UtcNow;

            var precioControl = await _context.PreciosControlExtra
                .AsNoTracking()
                .Where(p =>
                    !p.Eliminado &&
                    p.VigenciaDesde <= ahora &&
                    (p.VigenciaHasta == null ||
                     p.VigenciaHasta >= ahora))
                .OrderByDescending(p => p.VigenciaDesde)
                .Select(p => new
                {
                    p.ClavePrecioControlExtra,
                    p.PrecioPorControl
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (precioControl is null ||
                precioControl.PrecioPorControl * cotizacion.ControlesExtra
                    != cotizacion.PrecioControlesExtra)
            {
                throw new CotizacionConflictoException(
                    "El precio de controles extra cambió. Vuelve a cotizar.");
            }

            clavePrecioControlExtra = precioControl.ClavePrecioControlExtra;
            precioControlExtraUnitario = precioControl.PrecioPorControl;
        }

        if (cotizacion.RequierePagoPrevio)
        {
            throw new CotizacionConflictoException(
                "Esta modalidad requiere confirmar el pago previo antes de iniciar la sesión.");
        }

        // 7. Comprobar que no exista otra sesión activa en la consola.
        var existeSesionSinFinalizar = await _context.SesionesJuego
            .AsNoTracking()
            .AnyAsync(
                s => s.ClaveConsola == consola.ClaveConsola &&
                     !s.Eliminado &&
                     s.FechaHoraFin == null,
                cancellationToken);

        if (existeSesionSinFinalizar)
        {
            throw new CotizacionConflictoException(
                "La consola ya tiene una sesión sin finalizar.");
        }

        // 8. Preparar la sesión.
        var sesionPreparada = new SesionJuego
        {
            ClaveConsola = consola.ClaveConsola,
            ClaveJornada = jornadasAbiertas[0],
            ClaveDesvelada = solicitud.ClaveDesvelada,

            ClaveTarifa = cotizacion.ClaveTarifa,
            ClavePromocion = cotizacion.ClavePromocion,
            ClavePrecioControlExtra = clavePrecioControlExtra,

            ModalidadSesion = cotizacion.Modalidad,
            EstadoSesion = "Activa",
            FechaHoraInicio = DateTime.UtcNow,
            FechaHoraFin = null,

            DuracionContratadaMinutos = cotizacion.DuracionMinutos,
            TiempoPausadoMinutos = 0,
            FechaHoraInicioPausa = null,
            CantidadControles = cotizacion.CantidadControles,

            PrecioHoraAplicado = cotizacion.PrecioHoraAplicado,
            PrecioServicioAplicado = cotizacion.PrecioBase,
            PrecioControlExtraAplicado = precioControlExtraUnitario,

            Eliminado = false
        };

        // 9. Obtener el estado Ocupada.
        var claveEstadoOcupada = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e => !e.Eliminado && e.Nombre == "Ocupada")
            .Select(e => (int?)e.ClaveEstadoConsola)
            .SingleOrDefaultAsync(cancellationToken);

        if (claveEstadoOcupada is null)
        {
            throw new CotizacionConflictoException(
                "No existe un estado de consola Ocupada válido.");
        }

        // 10. Actualizar consola y registrar sesión.
        consola.ClaveEstadoConsola = claveEstadoOcupada.Value;

        _context.SesionesJuego.Add(sesionPreparada);

        await _context.SaveChangesAsync(cancellationToken);

        await transaccion.CommitAsync(cancellationToken);

        return new RegistrarSesionRespuestaDto(
            sesionPreparada.ClaveSesionJuego,
            sesionPreparada.ClaveConsola,
            sesionPreparada.ClaveJornada,
            sesionPreparada.ModalidadSesion,
            sesionPreparada.EstadoSesion,
            sesionPreparada.CantidadControles,
            sesionPreparada.DuracionContratadaMinutos,
            cotizacion.Total,
            cotizacion.RequierePagoPrevio
        );
    }
}
