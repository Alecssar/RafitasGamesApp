using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;
namespace RafitasGames.Infrastructure.Services.Sesiones;
public sealed class FinalizacionSesionService : IFinalizacionSesionService
{
    private readonly RafitasGamesDbContext _context;
    public FinalizacionSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }
    public async Task<CotizarCierreSesionRespuestaDto> CotizarCierreAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");

        var sesion = await _context.SesionesJuego
            .AsNoTracking()
            .SingleOrDefaultAsync(s => s.ClaveSesionJuego == claveSesionJuego && !s.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Sesión no encontrada.");
        return CalcularCierre(sesion, DateTime.UtcNow);
    }
    public async Task<ConsultarSesionRespuestaDto> FinalizarAsync(
        int claveSesionJuego,
        FinalizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await FinalizarEnTransaccionAsync(claveSesionJuego, solicitud, cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new CotizacionConflictoException(
                "Otra operación modificó la sesión o la caja. Consulta el estado antes de reintentar.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia. Consulta el estado antes de reintentar.");
        }
    }
    private async Task<ConsultarSesionRespuestaDto> FinalizarEnTransaccionAsync(
        int claveSesionJuego,
        FinalizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");
        ArgumentNullException.ThrowIfNull(solicitud);
        var metodo = solicitud.MetodoPago?.Trim();
        if (metodo is not ("Efectivo" or "Transferencia"))
            throw new ArgumentException("El método debe ser Efectivo o Transferencia.");
        if (solicitud.TotalConfirmado < 0 || solicitud.MontoRecibido < 0)
            throw new ArgumentException("Los importes no pueden ser negativos.");
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(System.Data.IsolationLevel.Serializable, cancellationToken);
        // Bloqueo por sesión: impide dos cierres o un cierre concurrente con pausa.
        var sesion = await _context.SesionesJuego
            .FromSqlInterpolated($"""
                SELECT * FROM "SesionJuego"
                WHERE "ClaveSesionJuego" = {claveSesionJuego}
                FOR UPDATE
                """)
            .SingleOrDefaultAsync(cancellationToken);
        if (sesion is null || sesion.Eliminado)
            throw new KeyNotFoundException("Sesión no encontrada.");
        var consola = await _context.Consolas
            .FromSqlInterpolated($"""
                SELECT * FROM "Consola"
                WHERE "ClaveConsola" = {sesion.ClaveConsola}
                FOR UPDATE
                """)
            .SingleOrDefaultAsync(cancellationToken);
        if (consola is null || consola.Eliminado)
            throw new CotizacionConflictoException("Consola asociada no encontrada.");
        var estadoConsola = await _context.EstadosConsola.AsNoTracking()
            .Where(e => e.ClaveEstadoConsola == consola.ClaveEstadoConsola && !e.Eliminado)
            .Select(e => e.Nombre)
            .SingleOrDefaultAsync(cancellationToken);

        bool esCierrePendiente =
     sesion.EstadoSesion == "PendientePagoCierre";

        if (esCierrePendiente)
        {
            if (metodo != "Efectivo")
                throw new CotizacionConflictoException(
                    "Una sesión pendiente de cierre solo puede liquidarse en efectivo.");

            if (sesion.FechaHoraInicio is null ||
                sesion.FechaHoraFin is null ||
                estadoConsola is not ("Ocupada" or "Pausada"))
            {
                throw new CotizacionConflictoException(
                    "La sesión no tiene un cierre pendiente válido.");
            }
        }
        else
        {
            if (estadoConsola !=
                (sesion.EstadoSesion == "Pausada" ? "Pausada" : "Ocupada"))
            {
                throw new CotizacionConflictoException(
                    "El estado de la consola no coincide con la sesión.");
            }
        }
        var jornadaAbierta = await _context.Jornadas.AsNoTracking()
            .AnyAsync(j => j.ClaveJornada == sesion.ClaveJornada &&
                           !j.Eliminado && j.FechaHoraCierre == null, cancellationToken);
        if (!jornadaAbierta)
            throw new CotizacionConflictoException("La Jornada asociada ya no está abierta.");
        var ahora = DateTime.UtcNow;

        decimal totalCierre;

        if (esCierrePendiente)
        {
            totalCierre = await _context.Pagos
                .Where(p =>
                    p.ClaveSesionJuego == sesion.ClaveSesionJuego &&
                    !p.Eliminado &&
                    p.MetodoPago == "Transferencia" &&
                    p.EstadoVerificacionTransferencia == "Rechazada" &&
                    p.FechaHoraPago == sesion.FechaHoraFin)
                .Select(p => (decimal?)p.MontoPagado)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new CotizacionConflictoException(
                    "No se encontró el pago de cierre rechazado.");
        }
        else
        {
            totalCierre = CalcularCierre(sesion, ahora).Total;
        }

        if (solicitud.TotalConfirmado != totalCierre)
            throw new CotizacionConflictoException(
                "El importe cambió antes de confirmar. Actualiza la cotización de cierre.");
        if (solicitud.MontoRecibido < totalCierre)
            throw new ArgumentException("El monto recibido es insuficiente.");
        if (totalCierre == 0 && solicitud.MontoRecibido != 0)
            throw new ArgumentException(
                "No debe registrarse un importe recibido cuando no existe saldo pendiente.");
        if (metodo == "Transferencia" && solicitud.MontoRecibido != totalCierre)
            throw new ArgumentException("Una transferencia debe coincidir con el importe exacto.");

        bool transferenciaPendiente =
          metodo == "Transferencia" && totalCierre > 0;


        if (sesion.EstadoSesion == "Pausada")
        {
            // Pausa exacta (ver PausaReanudacionSesionService).
            var segundosPausaActual = (long)(ahora - sesion.FechaHoraInicioPausa!.Value).TotalSeconds;
            sesion.TiempoPausadoMinutos = checked(sesion.TiempoPausadoMinutos +
                (int)(segundosPausaActual / 60));
            if (sesion.FechaHoraInicio is not null)
                sesion.FechaHoraInicio = sesion.FechaHoraInicio.Value.AddSeconds(segundosPausaActual % 60);
            sesion.FechaHoraInicioPausa = null;
        }
        // El monto registrado es el cargo real; el efectivo sobrante es cambio.
        if (totalCierre > 0)
        {
            _context.Pagos.Add(new Pago
            {
                ClaveJornada = sesion.ClaveJornada,
                ClaveSesionJuego = sesion.ClaveSesionJuego,
                ClaveDesvelada = null,
                MontoPagado = totalCierre,
                MetodoPago = metodo!,
                EstadoVerificacionTransferencia =
                    metodo == "Transferencia" ? "Pendiente" : null,
                FechaHoraPago = ahora,
                Eliminado = false
            });
        }
        if (!esCierrePendiente)
            sesion.FechaHoraFin = ahora;
        if (transferenciaPendiente)
        {
            sesion.EstadoSesion = "PendientePagoCierre";
            // La consola conserva su estado actual:
            // Ocupada o Pausada.
        }
        else
        {
            var estadoDisponible = await _context.EstadosConsola
                .AsNoTracking()
                .Where(e => e.Nombre == "Disponible" && !e.Eliminado)
                .Select(e => (int?)e.ClaveEstadoConsola)
                .SingleOrDefaultAsync(cancellationToken);
            if (estadoDisponible is null)
                throw new CotizacionConflictoException(
                    "No existe un estado Disponible válido.");
            sesion.EstadoSesion = "Finalizada";
            consola.ClaveEstadoConsola = estadoDisponible.Value;
        }
        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);
        return new ConsultarSesionRespuestaDto(
            sesion.ClaveSesionJuego,
            sesion.ClaveConsola,
            sesion.ClaveJornada,
            sesion.ModalidadSesion,
            sesion.EstadoSesion,
            sesion.FechaHoraInicio,
            sesion.FechaHoraFin,
            sesion.DuracionContratadaMinutos,
            sesion.TiempoPausadoMinutos,
            sesion.FechaHoraInicioPausa,
            sesion.CantidadControles
        );
    }
    private static CotizarCierreSesionRespuestaDto CalcularCierre(
    SesionJuego sesion, DateTime ahora)
    {
        if (sesion.FechaHoraFin is not null ||
            sesion.EstadoSesion is not ("Activa" or "Pausada"))
            throw new CotizacionConflictoException(
                "La sesión no puede finalizarse en su estado actual.");

        if (sesion.ModalidadSesion is not ("Abierto" or "Fijo" or "Promoción"))
            throw new CotizacionConflictoException(
                "La modalidad de sesión no es válida.");

        if (sesion.FechaHoraInicio is null ||
            sesion.FechaHoraInicio.Value > ahora)
            throw new CotizacionConflictoException(
                "Fecha de inicio inválida.");

        if (sesion.TiempoPausadoMinutos < 0 ||
            (sesion.EstadoSesion == "Pausada") !=
            (sesion.FechaHoraInicioPausa is not null))
            throw new CotizacionConflictoException(
                "Datos de pausa inconsistentes.");

        if (sesion.CantidadControles < 1 ||
            sesion.CantidadControles > 5)
            throw new CotizacionConflictoException(
                "Cantidad de controles inconsistente.");

        double segundosPausaActual = 0;

        if (sesion.EstadoSesion == "Pausada")
        {
            if (sesion.FechaHoraInicioPausa!.Value <
                    sesion.FechaHoraInicio.Value ||
                sesion.FechaHoraInicioPausa.Value > ahora)
                throw new CotizacionConflictoException(
                    "Fecha de pausa inválida.");

            segundosPausaActual =
                (ahora - sesion.FechaHoraInicioPausa.Value).TotalSeconds;
        }

        double segundosEfectivos = Math.Max(
            0,
            (ahora - sesion.FechaHoraInicio.Value).TotalSeconds -
            sesion.TiempoPausadoMinutos * 60d -
            segundosPausaActual);

        int horas = 0;
        decimal importeHoras = 0;

        if (sesion.ModalidadSesion == "Abierto")
        {
            if (sesion.PrecioHoraAplicado is null ||
                sesion.PrecioHoraAplicado <= 0)
                throw new CotizacionConflictoException(
                    "La sesión no tiene una tarifa por hora válida.");

            horas = Math.Max(
                1,
                checked((int)Math.Ceiling(segundosEfectivos / 3600d)));

            importeHoras = horas * sesion.PrecioHoraAplicado.Value;
        }
        else
        {
            if (sesion.PrecioServicioAplicado is null ||
                sesion.PrecioServicioAplicado <= 0)
                throw new CotizacionConflictoException(
                    "La sesión no tiene un precio base válido.");
        }

        int extras = Math.Max(0, sesion.CantidadControles - 2);

        if (extras > 0 &&
            (sesion.PrecioControlExtraAplicado is null ||
             sesion.PrecioControlExtraAplicado <= 0))
            throw new CotizacionConflictoException(
                "No existe un precio de controles extra válido.");

        var importeExtras =
            extras * (sesion.PrecioControlExtraAplicado ?? 0m);

        // Fijo / Promoción: los extra se cobraron al pagar o al agregarlos.
        // La sesión de una desvelada ya se pagó con la desvelada.
        // En ambos casos no se cobra nada al cerrar.
        if (sesion.ModalidadSesion != "Abierto" || sesion.ClaveDesvelada.HasValue)
        {
            importeHoras = 0m;
            importeExtras = 0m;
        }

        var total = decimal.Round(
            importeHoras + importeExtras,
            2,
            MidpointRounding.AwayFromZero);

        return new CotizarCierreSesionRespuestaDto(
            sesion.ClaveSesionJuego,
            (long)segundosEfectivos,
            horas,
            importeHoras,
            importeExtras,
            total
        );
    }
}