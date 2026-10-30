using RafitasGames.Application.Features.Desveladas.Dtos;

namespace RafitasGames.Application.Features.Desveladas.Interfaces;

public interface IPagoDesveladaService
{
    Task<RegistrarPagoDesveladaRespuestaDto> RegistrarPagoAsync(
        int claveDesvelada,
        RegistrarPagoDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}