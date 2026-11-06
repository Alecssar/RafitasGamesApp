namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record AgregarControlesSolicitudDto(
    int CantidadEsperada,
    int CantidadAgregar,
    decimal ImporteAdicionalConfirmado,
    // Fijo / Promoción: cómo pagó el cliente los controles extra (Efectivo o Transferencia).
    string? MetodoPago = null
);
