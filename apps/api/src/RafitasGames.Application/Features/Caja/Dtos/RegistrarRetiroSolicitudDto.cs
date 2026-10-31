namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record RegistrarRetiroSolicitudDto(
    decimal MontoRetirado,
    string Motivo
);
