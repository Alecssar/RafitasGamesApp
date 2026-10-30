namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record RegistrarPagoDesveladaRespuestaDto(
    int ClavePago,
    int ClaveDesvelada,
    string EstadoDesvelada,
    decimal Total,
    decimal AnticipoMinimo,
    decimal Pagado,
    decimal Saldo,
    bool AnticipoCubierto,
    bool ConfirmadaEnEstePago
);