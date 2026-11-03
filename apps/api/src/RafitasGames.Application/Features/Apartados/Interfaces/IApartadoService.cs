using RafitasGames.Application.Features.Apartados.Dtos;

namespace RafitasGames.Application.Features.Apartados.Interfaces;

public interface IApartadoService
{
    Task<IReadOnlyList<ApartadoDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default);

    Task<ApartadoDto?> ObtenerPorIdAsync(
        int claveApartado,
        CancellationToken cancellationToken = default);

    Task<ApartadoDto> CrearAsync(
        CrearApartadoSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    // El cliente llegó: el apartado pasa a "Atendido".
    Task<ApartadoDto> AtenderAsync(
        int claveApartado,
        CancellationToken cancellationToken = default);

    // El cliente no llegó: el apartado pasa a "Liberado".
    Task<ApartadoDto> LiberarAsync(
        int claveApartado,
        CancellationToken cancellationToken = default);
}
