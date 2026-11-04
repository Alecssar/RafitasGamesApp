using RafitasGames.Application.Features.Tarifas.Dtos;

namespace RafitasGames.Application.Features.Tarifas.Interfaces;

public interface ITarifaService
{
    Task<ConfiguracionTarifasDto> ObtenerVigentesAsync(
        CancellationToken cancellationToken = default);

    Task<ConfiguracionTarifasDto> ActualizarAsync(
        ActualizarTarifasSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
