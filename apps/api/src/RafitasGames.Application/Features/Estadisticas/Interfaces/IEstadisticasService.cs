using RafitasGames.Application.Features.Estadisticas.Dtos;

namespace RafitasGames.Application.Features.Estadisticas.Interfaces;

public interface IEstadisticasService
{
    Task<EstadisticasDto> ObtenerAsync(
        DateTime desde,
        DateTime hasta,
        CancellationToken cancellationToken = default);
}