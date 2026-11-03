using RafitasGames.Application.Features.Configuracion.Dtos;

namespace RafitasGames.Application.Features.Configuracion.Interfaces;

public interface IConfiguracionConsultaService
{
    Task<ConfiguracionNegocioDto> ObtenerAsync(
        CancellationToken cancellationToken = default);
}