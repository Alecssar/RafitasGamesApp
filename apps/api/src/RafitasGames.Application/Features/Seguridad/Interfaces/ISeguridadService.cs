using RafitasGames.Application.Features.Seguridad.Dtos;

namespace RafitasGames.Application.Features.Seguridad.Interfaces;

public interface ISeguridadService
{
    Task<EstadoClavesDto> ObtenerEstadoAsync(
        CancellationToken cancellationToken = default);

    Task<EstadoClavesDto> ActualizarClavesAsync(
        ActualizarClavesSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<bool> VerificarAsync(
        VerificarClaveSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
