namespace RafitasGames.Application.Features.Tarifas.Dtos;

// Clave: "T{claveTarifa}" para tarifas o "P{clavePromocion}" para promociones.
public sealed record TarifaOpcionDto(
    string Clave,
    string Descripcion,
    decimal PrecioActual
);
