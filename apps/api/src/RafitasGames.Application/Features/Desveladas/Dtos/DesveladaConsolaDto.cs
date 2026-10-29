namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record DesveladaConsolaDto(
    int ClaveConsola,
    int NumeroConsola,
    string TipoConsola,
    int CantidadPersonas,
    decimal PrecioPorPersona,
    decimal Subtotal
);
