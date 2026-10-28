
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Application.Features.Sesiones.Exceptions;


namespace RafitasGames.Infrastructure.Services.Sesiones;
public sealed class ConsultaSesionService : IConsultaSesionService
{
    private readonly RafitasGamesDbContext _context;
    public ConsultaSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }
    public async Task<ConsultarSesionRespuestaDto> ObtenerPorClaveAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");
        var sesion = await _context.SesionesJuego
            .AsNoTracking()
            .Where(s =>
                s.ClaveSesionJuego == claveSesionJuego &&
                !s.Eliminado)
            .Select(s => new ConsultarSesionRespuestaDto(
                s.ClaveSesionJuego,
                s.ClaveConsola,
                s.ClaveJornada,
                s.ModalidadSesion,
                s.EstadoSesion,
                s.FechaHoraInicio,
                s.FechaHoraFin,
                s.DuracionContratadaMinutos,
                s.TiempoPausadoMinutos,
                s.FechaHoraInicioPausa,
                s.CantidadControles
            ))
            .SingleOrDefaultAsync(cancellationToken);
        if (sesion is null)
            throw new KeyNotFoundException(
                "Sesión no encontrada.");
        return sesion;
    }

    public async Task<ConsultarSesionRespuestaDto> ObtenerActivaPorConsolaAsync(
        int claveConsola,
        CancellationToken cancellationToken = default)
    {
        if (claveConsola <= 0)
            throw new ArgumentException("Clave de consola inválida.");

        var sesiones = await _context.SesionesJuego
            .AsNoTracking()
            .Where(s =>
                s.ClaveConsola == claveConsola &&
                !s.Eliminado &&
                s.FechaHoraFin == null &&
                (s.EstadoSesion == "Activa" ||
                 s.EstadoSesion == "Pausada"))
            .Select(s => new ConsultarSesionRespuestaDto(
                s.ClaveSesionJuego,
                s.ClaveConsola,
                s.ClaveJornada,
                s.ModalidadSesion,
                s.EstadoSesion,
                s.FechaHoraInicio,
                s.FechaHoraFin,
                s.DuracionContratadaMinutos,
                s.TiempoPausadoMinutos,
                s.FechaHoraInicioPausa,
                s.CantidadControles
            ))
            .Take(2)
            .ToListAsync(cancellationToken);
        if (sesiones.Count == 0)
            throw new KeyNotFoundException(
                "La consola no tiene una sesión activa.");

        if (sesiones.Count > 1)
            throw new CotizacionConflictoException(
                "La consola tiene varias sesiones sin finalizar.");
        return sesiones[0];
    }
}