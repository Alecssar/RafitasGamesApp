namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record RegistrarDesveladaRespuestaDto(
    int ClaveDesvelada,
    string EstadoDesvelada,
    DateTime FechaHoraProgramada,
    int TotalConsolas,
    int TotalPersonas,
    decimal Total,
    decimal AnticipoMinimo,
    decimal Pagado,
    decimal Saldo
);