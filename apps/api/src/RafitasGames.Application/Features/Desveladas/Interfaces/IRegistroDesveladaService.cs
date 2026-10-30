using RafitasGames.Application.Features.Desveladas.Dtos;

namespace RafitasGames.Application.Features.Desveladas.Interfaces;

public interface IRegistroDesveladaService
{
    Task<RegistrarDesveladaRespuestaDto> RegistrarAsync(
        RegistrarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}