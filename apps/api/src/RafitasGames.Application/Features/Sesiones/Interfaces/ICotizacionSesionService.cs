
using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;

public interface ICotizacionSesionService
{
    Task<CotizarSesionRespuestaDto> CotizarAsync(
        CotizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}