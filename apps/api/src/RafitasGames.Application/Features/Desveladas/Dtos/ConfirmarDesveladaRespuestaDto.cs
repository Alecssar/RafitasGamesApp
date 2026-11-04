namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record ConfirmarDesveladaRespuestaDto(
    int ClaveDesvelada,
    string EstadoDesvelada,
    decimal Total,
    decimal AnticipoMinimo,
    decimal Pagado,
    decimal Saldo
);