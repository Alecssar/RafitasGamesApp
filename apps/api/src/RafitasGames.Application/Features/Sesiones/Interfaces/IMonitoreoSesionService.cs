
using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;

public interface IMonitoreoSesionService
{
    Task<MonitoreoSesionRespuestaDto> ObtenerAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
}
