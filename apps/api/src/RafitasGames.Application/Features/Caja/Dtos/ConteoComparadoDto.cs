namespace RafitasGames.Application.Features.Caja.Dtos;

// Diferencia = CantidadFisica - CantidadSistema (negativo = faltante).
public sealed record ConteoComparadoDto(
    int ClaveTipoArticulo,
    string Nombre,
    int CantidadSistema,
    int CantidadFisica,
    int Diferencia
);
