namespace RafitasGames.Application.Features.Jornadas.Dtos;

public sealed record AbrirJornadaSolicitudDto(
    decimal FondoInicial,
    IReadOnlyList<ConteoArticuloDto> ConteoInicial
);