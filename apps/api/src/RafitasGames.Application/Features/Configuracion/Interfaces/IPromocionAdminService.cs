using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using RafitasGames.Application.Features.Configuracion.Dtos;

namespace RafitasGames.Application.Features.Configuracion.Interfaces;

public interface IPromocionAdminService
{
    Task<IReadOnlyList<TipoConsolaOpcionDto>> ObtenerTiposConsolaAsync(
        CancellationToken cancellationToken = default);

    Task<PromocionConfigDto> CrearAsync(
        GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<PromocionConfigDto> ReemplazarAsync(
        int clavePromocion,
        GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<PromocionConfigDto> TerminarAsync(
        int clavePromocion,
        CancellationToken cancellationToken = default);

      Task<IReadOnlyList<PromocionConfigDto>> ObtenerTodasAsync(
    CancellationToken cancellationToken = default);
}