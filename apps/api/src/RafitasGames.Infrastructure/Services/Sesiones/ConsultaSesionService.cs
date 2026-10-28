
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;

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
}