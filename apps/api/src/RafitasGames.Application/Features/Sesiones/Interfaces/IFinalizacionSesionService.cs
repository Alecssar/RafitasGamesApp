using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;
public interface IFinalizacionSesionService
{
    Task<ConsultarSesionRespuestaDto> FinalizarAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
}