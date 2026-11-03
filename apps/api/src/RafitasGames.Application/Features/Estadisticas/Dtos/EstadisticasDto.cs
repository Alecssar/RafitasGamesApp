using RafitasGames.Application.Features.Consolas.Dtos;

namespace RafitasGames.Application.Features.Estadisticas.Dtos;

public sealed record IngresosPorOrigenDto(int Cantidad, decimal Ingresos);

public sealed record FormasPagoDto(decimal Efectivo, decimal Transferencias);

public sealed record CorteHistorialDto(
    int ClaveCorte,
    DateTime FechaHoraPrecorte,
    decimal EfectivoEsperado,
    decimal EfectivoContado,
    decimal Diferencia,
    bool Confirmado
);

public sealed record EstadisticasDto(
    DateTime Desde,
    DateTime Hasta,
    decimal IngresosTotales,
    IngresosPorOrigenDto SesionesNormales,
    IngresosPorOrigenDto Desveladas,
    FormasPagoDto FormasPago,
    IReadOnlyList<CorteHistorialDto> Cortes,
    ConsolasResumenDto EstadoConsolas,
    bool SinDatos
);