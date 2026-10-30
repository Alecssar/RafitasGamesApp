namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record RetiroDto(
    int ClaveRetiro,
    decimal MontoRetirado,
    string Motivo,
    DateTime FechaHoraRetiro
);
