using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;

public interface IControlesSesionService
{
    Task<CotizarControlesRespuestaDto> CotizarAdicionAsync(
        int claveSesionJuego,
        int cantidadAgregar,
        CancellationToken cancellationToken = default);

    Task<ConsultarSesionRespuestaDto> AgregarAsync(
        int claveSesionJuego,
        AgregarControlesSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
