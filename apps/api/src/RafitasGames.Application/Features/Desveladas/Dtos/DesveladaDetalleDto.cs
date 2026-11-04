namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record DesveladaDetalleDto(
    int ClaveDesvelada,
    string NombreCliente,
    string TelefonoCliente,
    DateTime FechaHoraProgramada,
    string EstadoDesvelada,
    decimal Total,
    decimal Pagado,
    decimal Saldo,
    decimal AnticipoMinimo,
    bool AnticipoCubierto,
    IReadOnlyList<DesveladaConsolaDto> Consolas,
    IReadOnlyList<DesveladaPagoDto> Pagos
);