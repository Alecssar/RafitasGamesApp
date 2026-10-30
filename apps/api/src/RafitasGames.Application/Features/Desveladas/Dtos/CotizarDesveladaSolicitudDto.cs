namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record CotizarDesveladaSolicitudDto(
    DateTime FechaHoraProgramada,
    IReadOnlyList<DesveladaConsolaSolicitudDto> Consolas
);
