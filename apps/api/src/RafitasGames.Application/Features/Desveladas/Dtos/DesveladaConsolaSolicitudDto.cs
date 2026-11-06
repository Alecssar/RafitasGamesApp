namespace RafitasGames.Application.Features.Desveladas.Dtos;

public sealed record DesveladaConsolaSolicitudDto(
    int ClaveConsola,
    int CantidadPersonas,
    // Tipo elegido por el encargado (Series S / X). Si no se manda, se usa el de la consola.
    int? ClaveTipoConsola = null
);