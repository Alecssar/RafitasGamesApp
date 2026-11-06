using RafitasGames.Application.Features.Sesiones.Exceptions;
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;
using Npgsql;
namespace RafitasGames.Infrastructure.Services.Sesiones;
public sealed class PausaReanudacionSesionService
    : IPausaReanudacionSesionService
{
    private readonly RafitasGamesDbContext _context;
    public PausaReanudacionSesionService(
        RafitasGamesDbContext context)
    {
        _context = context;
    }
    public Task<ConsultarSesionRespuestaDto> PausarAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        return EjecutarProtegidoAsync(
            () => PausarConTransaccionAsync(
                claveSesionJuego, cancellationToken));
    }
    public Task<ConsultarSesionRespuestaDto> ReanudarAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        return EjecutarProtegidoAsync(
            () => ReanudarConTransaccionAsync(
                claveSesionJuego, cancellationToken));
    }
    private static async Task<ConsultarSesionRespuestaDto>
        EjecutarProtegidoAsync(
            Func<Task<ConsultarSesionRespuestaDto>> operacion)
    {
        try
        {
            return await operacion();
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new CotizacionConflictoException(
                "Conflicto al actualizar la sesión.");
        }
    }
    private async Task<ConsultarSesionRespuestaDto> PausarConTransaccionAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException(
                "Clave de sesión inválida.");
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);
        var sesion = await _context.SesionesJuego
            .FromSqlInterpolated($"""
            SELECT * FROM "SesionJuego"
            WHERE "ClaveSesionJuego" = {claveSesionJuego}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken);
        if (sesion is null || sesion.Eliminado)
        {
            throw new KeyNotFoundException(
                "Sesión no encontrada.");
        }
        if (sesion.EstadoSesion != "Activa" ||
            sesion.FechaHoraInicio is null ||
            sesion.FechaHoraFin is not null ||
            sesion.FechaHoraInicioPausa is not null)
        {
            throw new CotizacionConflictoException(
                "Solo se puede pausar una sesión activa.");
        }
        var consola = await _context.Consolas
            .FromSqlInterpolated($"""
        SELECT * FROM "Consola"
        WHERE "ClaveConsola" = {sesion.ClaveConsola}
        FOR UPDATE
        """)
            .SingleOrDefaultAsync(cancellationToken);
        if (consola is null || consola.Eliminado)
        {
            throw new CotizacionConflictoException(
                "La consola asociada no está disponible.");
        }
        var estadoActual = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e =>
                e.ClaveEstadoConsola == consola.ClaveEstadoConsola &&
                !e.Eliminado)
            .Select(e => e.Nombre)
            .SingleOrDefaultAsync(cancellationToken);
        if (estadoActual != "Ocupada")
        {
            throw new CotizacionConflictoException(
                "La consola debe estar Ocupada para pausar la sesión.");
        }
        var claveEstadoPausada = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e => !e.Eliminado && e.Nombre == "Pausada")
            .Select(e => (int?)e.ClaveEstadoConsola)
            .SingleOrDefaultAsync(cancellationToken);
        if (claveEstadoPausada is null)
        {
            throw new CotizacionConflictoException(
                "No existe un estado de consola Pausada válido.");
        }
        sesion.EstadoSesion = "Pausada";
        sesion.FechaHoraInicioPausa = DateTime.UtcNow;
        consola.ClaveEstadoConsola = claveEstadoPausada.Value;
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
    private async Task<ConsultarSesionRespuestaDto> ReanudarConTransaccionAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException(
                "Clave de sesión inválida.");
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);
        // 1. Bloquear la sesión.
        var sesion = await _context.SesionesJuego
            .FromSqlInterpolated($"""
            SELECT * FROM "SesionJuego"
            WHERE "ClaveSesionJuego" = {claveSesionJuego}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken);
        if (sesion is null || sesion.Eliminado)
        {
            throw new KeyNotFoundException(
                "Sesión no encontrada.");
        }
        // 2. Validar que realmente esté pausada.
        if (sesion.EstadoSesion != "Pausada" ||
            sesion.FechaHoraInicio is null ||
            sesion.FechaHoraFin is not null ||
            sesion.FechaHoraInicioPausa is null)
        {
            throw new CotizacionConflictoException(
                "Solo se puede reanudar una sesión pausada.");
        }
        // 3. Bloquear la consola asociada.
        var consola = await _context.Consolas
            .FromSqlInterpolated($"""
            SELECT * FROM "Consola"
            WHERE "ClaveConsola" = {sesion.ClaveConsola}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken);
        if (consola is null || consola.Eliminado)
        {
            throw new CotizacionConflictoException(
                "La consola asociada no está disponible.");
        }
        var estadoActual = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e =>
                e.ClaveEstadoConsola == consola.ClaveEstadoConsola &&
                !e.Eliminado)
            .Select(e => e.Nombre)
            .SingleOrDefaultAsync(cancellationToken);
        if (estadoActual != "Pausada")
        {
            throw new CotizacionConflictoException(
                "La consola debe estar Pausada para reanudar.");
        }
        // 4. Obtener el estado Ocupada.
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
        // 5. Acumular el tiempo pausado.
        var ahora = DateTime.UtcNow;
        var inicioPausa = sesion.FechaHoraInicioPausa.Value;
        if (ahora < inicioPausa)
        {
            throw new CotizacionConflictoException(
                "La fecha de pausa es posterior a la fecha actual.");
        }
        // La pausa se guarda exacta: los minutos completos en TiempoPausadoMinutos
        // y los segundos sobrantes recorriendo el inicio. Antes se redondeaba hacia
        // arriba al minuto y en pausas cortas el reloj regresaba al inicio.
        var segundosPausa = (long)(ahora - inicioPausa).TotalSeconds;
        var minutosPausa = checked((int)(segundosPausa / 60));
        sesion.TiempoPausadoMinutos = checked(
            sesion.TiempoPausadoMinutos + minutosPausa);
        if (sesion.FechaHoraInicio is not null)
            sesion.FechaHoraInicio = sesion.FechaHoraInicio.Value.AddSeconds(segundosPausa % 60);
        // 6. Reanudar sesión y consola.
        sesion.EstadoSesion = "Activa";
        sesion.FechaHoraInicioPausa = null;
        consola.ClaveEstadoConsola = claveEstadoOcupada.Value;
        // 7. Guardar ambos cambios.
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
}