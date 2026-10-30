namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record CotizarDesveladaRespuestaDto(
    DateTime FechaHoraProgramada,
    IReadOnlyList<CotizarDesveladaConsolaDto> Consolas,
    int TotalPersonas,
    decimal Total,
    decimal PorcentajeAnticipo,
    decimal AnticipoMinimo
);