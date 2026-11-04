using System;

namespace RafitasGames.Application.Features.Configuracion.Dtos;

public sealed record GuardarPromocionSolicitudDto(
    int ClaveTipoConsola,
    int DuracionHoras,
    decimal Precio,
    DateTime? VigenciaDesde,
    DateTime? VigenciaHasta
);