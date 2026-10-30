using RafitasGames.Application.Features.Jornadas.Dtos;

namespace RafitasGames.Application.Features.Jornadas.Interfaces;

public interface IJornadaService
{
    Task<JornadaDto?> ObtenerActualAsync(
        CancellationToken cancellationToken = default);

    Task<JornadaDto> AbrirAsync(
        AbrirJornadaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    // Artículos del catálogo para capturar el conteo inicial.
    Task<IReadOnlyList<ArticuloDto>> ObtenerArticulosAsync(
        CancellationToken cancellationToken = default);
}