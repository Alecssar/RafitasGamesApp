namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record CambiarConsolaSolicitudDto(
    int ClaveConsolaOrigenEsperada,
    int ClaveConsolaDestino);
