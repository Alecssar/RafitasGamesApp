namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record CotizarDesveladaConsolaDto(
    int ClaveConsola,
    int NumeroConsola,
    string TipoConsola,
    int CantidadPersonas,
    int ClaveTarifa,
    decimal PrecioPorPersona,
    decimal Subtotal
);