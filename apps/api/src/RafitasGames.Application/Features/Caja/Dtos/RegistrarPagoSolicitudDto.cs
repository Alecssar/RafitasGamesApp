namespace RafitasGames.Application.Features.Caja.Dtos;

// MetodoPago: "Efectivo" o "Transferencia".
public sealed record RegistrarPagoSolicitudDto(
    decimal MontoRecibido,
    string MetodoPago
);
