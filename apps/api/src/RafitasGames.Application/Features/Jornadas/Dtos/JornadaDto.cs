namespace RafitasGames.Application.Features.Jornadas.Dtos;

public sealed record JornadaDto(
    int ClaveJornada,
    DateTime FechaHoraApertura,
    DateTime? FechaHoraCierre,
    decimal FondoInicial,
    bool Abierta
);