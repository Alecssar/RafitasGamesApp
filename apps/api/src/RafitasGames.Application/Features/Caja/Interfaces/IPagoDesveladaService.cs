using RafitasGames.Application.Features.Caja.Dtos;

namespace RafitasGames.Application.Features.Caja.Interfaces;

public interface IPagoDesveladaService
{
    Task<ResumenPagoDesveladaDto> ObtenerResumenAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default);

    Task<PagoRegistradoDto> RegistrarPagoAsync(
        int claveDesvelada,
        RegistrarPagoSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
