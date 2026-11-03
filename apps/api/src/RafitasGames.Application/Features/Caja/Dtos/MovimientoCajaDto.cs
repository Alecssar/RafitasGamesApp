namespace RafitasGames.Application.Features.Caja.Dtos;

// Tipo: "Cobro" (efectivo), "Transferencia" o "Retiro".
// Monto positivo = entrada · negativo = salida.
public sealed record MovimientoCajaDto(
    DateTime FechaHora,
    string Tipo,
    string Motivo,
    decimal Monto
);
