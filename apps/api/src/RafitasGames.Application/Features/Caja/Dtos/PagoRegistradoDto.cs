namespace RafitasGames.Application.Features.Caja.Dtos;

// TipoPago: "PagoCompleto", "Anticipo" o "PagoRestante".
public sealed record PagoRegistradoDto(
    int ClavePago,
    int ClaveDesvelada,
    string TipoPago,
    decimal MontoPagado,
    string MetodoPago,
    string? EstadoVerificacionTransferencia,
    DateTime FechaHoraPago,
    decimal Total,
    decimal Pagado,
    decimal SaldoPosterior
);
