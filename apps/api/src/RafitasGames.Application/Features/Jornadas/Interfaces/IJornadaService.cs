using RafitasGames.Application.Features.Jornadas.Dtos;

namespace RafitasGames.Application.Features.Jornadas.Interfaces;

public interface IJornadaService
{
    Task<JornadaDto?> ObtenerActualAsync(
        CancellationToken cancellationToken = default);

    Task<JornadaDto> AbrirAsync(
        AbrirJornadaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}