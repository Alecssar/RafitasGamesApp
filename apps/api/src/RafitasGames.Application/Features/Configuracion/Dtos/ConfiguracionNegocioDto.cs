namespace RafitasGames.Application.Features.Configuracion.Dtos;

public sealed record TarifaConfigDto(
    int ClaveTarifa,
    string TipoConsola,
    string TipoServicio,
    decimal Precio,
    DateTime VigenciaDesde,
    DateTime? VigenciaHasta,
    bool Vigente
);

public sealed record PromocionConfigDto(
    int ClavePromocion,
    string TipoConsola,
    int DuracionHoras,
    decimal Precio,
    DateTime VigenciaDesde,
    DateTime? VigenciaHasta,
    bool Vigente
);

public sealed record ControlExtraConfigDto(
    int ClavePrecioControlExtra,
    decimal PrecioPorControl,
    DateTime VigenciaDesde,
    DateTime? VigenciaHasta,
    bool Vigente
);

public sealed record TipoArticuloConfigDto(int ClaveTipoArticulo, string Nombre);

public sealed record ConfiguracionNegocioDto(
    IReadOnlyList<TarifaConfigDto> Tarifas,
    IReadOnlyList<PromocionConfigDto> Promociones,
    IReadOnlyList<ControlExtraConfigDto> ControlesExtra,
    IReadOnlyList<TipoArticuloConfigDto> TiposArticulo
);