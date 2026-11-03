using RafitasGames.Application.Features.Desveladas.Dtos;

namespace RafitasGames.Application.Features.Desveladas.Interfaces;

public interface IConfirmacionDesveladaService
{
    Task<ConfirmarDesveladaRespuestaDto> ConfirmarAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default);
}