namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record CorteResumenDto(
    int ClaveCorte,
    string Folio,
    int ClaveJornada,
    DateTime FechaHoraApertura,
    DateTime? FechaHoraCierre,
    decimal Diferencia,
    string Estado
);
