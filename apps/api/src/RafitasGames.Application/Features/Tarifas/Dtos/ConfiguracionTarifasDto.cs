namespace RafitasGames.Application.Features.Tarifas.Dtos;

public sealed record ConfiguracionTarifasDto(
    IReadOnlyList<TarifaOpcionDto> Tarifas,
    decimal? PrecioControlExtra
);
