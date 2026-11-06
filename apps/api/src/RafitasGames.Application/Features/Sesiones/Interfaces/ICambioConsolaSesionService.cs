using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;

public interface ICambioConsolaSesionService
{
    Task<OpcionesCambioConsolaRespuestaDto> ConsultarOpcionesAsync(
        int claveSesionJuego, CancellationToken cancellationToken = default);

    Task<ConsultarSesionRespuestaDto> CambiarAsync(
        int claveSesionJuego, CambiarConsolaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
