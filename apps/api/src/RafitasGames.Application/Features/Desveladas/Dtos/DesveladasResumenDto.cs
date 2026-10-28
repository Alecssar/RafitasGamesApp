namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record DesveladaResumenDto(
    int ClaveDesvelada,
    string NombreCliente,
    string TelefonoCliente,
    DateTime FechaHoraProgramada,
    string EstadoDesvelada,
    int TotalConsolas,
    int TotalPersonas,
    decimal Total,
    decimal Pagado,
    decimal Saldo
);