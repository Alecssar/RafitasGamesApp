using RafitasGames.Application.Features.Desveladas.Dtos;

namespace RafitasGames.Application.Features.Desveladas.Interfaces;

public interface IDesveladaConsultaService
{
    Task<IReadOnlyList<DesveladaResumenDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default);

    Task<DesveladaDetalleDto?> ObtenerPorIdAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default);
}