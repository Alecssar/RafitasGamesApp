namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record RegistrarPagoDesveladaSolicitudDto(
    decimal Monto,
    string MetodoPago
);