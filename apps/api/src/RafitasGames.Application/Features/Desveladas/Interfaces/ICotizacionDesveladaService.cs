using RafitasGames.Application.Features.Desveladas.Dtos;

namespace RafitasGames.Application.Features.Desveladas.Interfaces;

public interface ICotizacionDesveladaService
{
    Task<CotizarDesveladaRespuestaDto> CotizarAsync(
        CotizarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}