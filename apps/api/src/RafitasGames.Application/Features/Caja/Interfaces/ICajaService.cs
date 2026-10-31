using RafitasGames.Application.Features.Caja.Dtos;

namespace RafitasGames.Application.Features.Caja.Interfaces;

public interface ICajaService
{
    Task<ResumenCajaDto> ObtenerResumenAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<RetiroDto>> ObtenerRetirosAsync(
        CancellationToken cancellationToken = default);

    Task<RetiroDto> RegistrarRetiroAsync(
        RegistrarRetiroSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
