
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Infrastructure.Services.Desveladas;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class MonitoreoSesionService : IMonitoreoSesionService
{
    private readonly RafitasGamesDbContext _context;

    public MonitoreoSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<MonitoreoSesionRespuestaDto> ObtenerAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");

        var sesion = await _context.SesionesJuego
            .AsNoTracking()
            .SingleOrDefaultAsync(
                s => s.ClaveSesionJuego == claveSesionJuego &&
                     !s.Eliminado,
                cancellationToken);

        if (sesion is null)
            throw new KeyNotFoundException("Sesión no encontrada.");

        if (sesion.FechaHoraInicio is null)
            throw new CotizacionConflictoException(
                "La sesión no tiene fecha de inicio.");

        // Sesión de desvelada: sin reloj, se libera sola a la apertura del día siguiente.
        DateTime? liberacionDesvelada = null;
        if (sesion.ClaveDesvelada.HasValue)
        {
            var programada = await _context.Desveladas
                .AsNoTracking()
                .Where(d => d.ClaveDesvelada == sesion.ClaveDesvelada.Value)
                .Select(d => (DateTime?)d.FechaHoraProgramada)
                .FirstOrDefaultAsync(cancellationToken);
            if (programada.HasValue)
                liberacionDesvelada = LiberacionDesveladas.HoraLiberacionUtc(programada.Value);
        }

        var ahora = DateTime.UtcNow;
        var inicio = sesion.FechaHoraInicio.Value;
        var referencia = sesion.FechaHoraFin ?? ahora;

        if (referencia < inicio ||
            sesion.TiempoPausadoMinutos < 0 ||
            sesion.DuracionContratadaMinutos < 0)
            throw new CotizacionConflictoException(
                "Los tiempos registrados son inconsistentes.");

        if (sesion.EstadoSesion == "Pausada" &&
            (sesion.FechaHoraInicioPausa is null ||
             sesion.FechaHoraFin is not null))
            throw new CotizacionConflictoException(
                "El estado de pausa es inconsistente.");

        if (sesion.EstadoSesion != "Pausada" &&
            sesion.FechaHoraInicioPausa is not null)
            throw new CotizacionConflictoException(
                "Existe una pausa sin cerrar.");

        long transcurrido = Math.Max(
            0L, (long)(referencia - inicio).TotalSeconds);

        long pausado = (long)sesion.TiempoPausadoMinutos * 60;

        if (sesion.EstadoSesion == "Pausada")
        {
            var inicioPausa = sesion.FechaHoraInicioPausa!.Value;

            if (inicioPausa < inicio || inicioPausa > ahora)
                throw new CotizacionConflictoException(
                    "La fecha de pausa es inválida.");

            pausado += (long)(ahora - inicioPausa).TotalSeconds;
        }

        pausado = Math.Min(pausado, transcurrido);

        long efectivo = Math.Max(0L, transcurrido - pausado);

        long? restante = sesion.DuracionContratadaMinutos is int duracion
            ? Math.Max(0L, (long)duracion * 60 - efectivo)
            : null;

        return new MonitoreoSesionRespuestaDto(
            sesion.ClaveSesionJuego,
            sesion.ClaveConsola,
            sesion.ModalidadSesion,
            sesion.EstadoSesion,
            ahora,
            sesion.DuracionContratadaMinutos,
            transcurrido,
            pausado,
            efectivo,
            restante,
            sesion.CantidadControles,
            sesion.ClaveDesvelada,
            liberacionDesvelada
        );
    }
}
