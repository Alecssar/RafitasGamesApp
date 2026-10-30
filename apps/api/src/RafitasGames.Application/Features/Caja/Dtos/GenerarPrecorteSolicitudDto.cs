using RafitasGames.Application.Features.Jornadas.Dtos;

namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record GenerarPrecorteSolicitudDto(
    decimal EfectivoContado,
    IReadOnlyList<ConteoArticuloDto> ConteoFinal
);
