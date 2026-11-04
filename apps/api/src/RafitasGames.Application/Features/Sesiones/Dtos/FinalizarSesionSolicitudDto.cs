namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record FinalizarSesionSolicitudDto(
    string MetodoPago,
    decimal TotalConfirmado,
    decimal MontoRecibido
);
