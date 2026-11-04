namespace RafitasGames.Application.Features.Transferencias.Dtos;

// Origen: "Desvelada" o "Sesión". Estado: "Pendiente" o "Verificada".
public sealed record TransferenciaDto(
    int ClavePago,
    string Folio,
    decimal MontoPagado,
    string Origen,
    string Descripcion,
    string Estado,
    DateTime FechaHoraPago
);
