using RafitasGames.Application.Features.Sesiones.Dtos;
namespace RafitasGames.Application.Features.Sesiones.Interfaces;
public interface IFinalizacionSesionService
{
    Task<CotizarCierreSesionRespuestaDto> CotizarCierreAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
    Task<ConsultarSesionRespuestaDto> FinalizarAsync(
        int claveSesionJuego,
        FinalizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}