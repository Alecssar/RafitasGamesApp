using RafitasGames.Application.Features.Configuracion.Dtos;

namespace RafitasGames.Application.Features.Configuracion.Interfaces;

public interface ITipoArticuloAdminService
{
    Task<TipoArticuloConfigDto> CrearAsync(
        GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<TipoArticuloConfigDto> ReemplazarAsync(
        int claveTipoArticulo,
        GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<TipoArticuloConfigDto> TerminarAsync(
        int claveTipoArticulo,
        CancellationToken cancellationToken = default);
}