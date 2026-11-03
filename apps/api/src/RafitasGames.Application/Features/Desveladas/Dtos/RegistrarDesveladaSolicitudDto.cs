namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record RegistrarDesveladaSolicitudDto(
    string NombreCliente,
    string TelefonoCliente,
    DateTime FechaHoraProgramada,
    IReadOnlyList<DesveladaConsolaSolicitudDto> Consolas
);