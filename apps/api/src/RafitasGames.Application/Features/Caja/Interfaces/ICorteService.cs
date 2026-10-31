using RafitasGames.Application.Features.Caja.Dtos;

namespace RafitasGames.Application.Features.Caja.Interfaces;

public interface ICorteService
{
    Task<CorteDetalleDto> GenerarPrecorteAsync(
        GenerarPrecorteSolicitudDto solicitud,
        CancellationToken cancellationToken = default);

    Task<CorteDetalleDto> ObtenerPrecortePendienteAsync(
        CancellationToken cancellationToken = default);

    Task<CorteDetalleDto> ConfirmarCierreAsync(
        int claveCorte,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<CorteResumenDto>> ObtenerHistorialAsync(
        CancellationToken cancellationToken = default);

    Task<CorteDetalleDto?> ObtenerPorIdAsync(
        int claveCorte,
        CancellationToken cancellationToken = default);
}
