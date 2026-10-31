namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record ConteoArticuloDetalleDto(
    int ClaveTipoArticulo,
    string Nombre,
    int Cantidad
);
