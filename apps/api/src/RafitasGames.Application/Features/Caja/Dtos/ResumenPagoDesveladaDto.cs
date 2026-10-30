namespace RafitasGames.Application.Features.Caja.Dtos;

// Datos de la pantalla "Registrar pago" de una desvelada.
// TipoPago: "PagoInicial" (aún sin pagos) o "PagoRestante" (ya hay anticipo).
public sealed record ResumenPagoDesveladaDto(
    int ClaveDesvelada,
    string NombreCliente,
    int NumeroPersonas,
    decimal Total,
    decimal Pagado,
    decimal Saldo,
    decimal AnticipoMinimo,
    string TipoPago
);
