namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record DesveladaPagoDto(
    int ClavePago,
    decimal MontoPagado,
    string MetodoPago,
    string? EstadoVerificacionTransferencia,
    DateTime FechaHoraPago
);
