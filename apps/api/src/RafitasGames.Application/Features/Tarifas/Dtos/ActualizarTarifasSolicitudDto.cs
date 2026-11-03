namespace RafitasGames.Application.Features.Tarifas.Dtos;

// Se puede cambiar una tarifa, el cargo extra, o ambos.
public sealed record ActualizarTarifasSolicitudDto(
    string? ClaveTarifa,
    decimal? NuevoPrecio,
    decimal? NuevoPrecioControlExtra
);
