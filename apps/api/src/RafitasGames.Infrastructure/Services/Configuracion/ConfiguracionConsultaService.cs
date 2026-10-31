using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Configuracion.Dtos;
using RafitasGames.Application.Features.Configuracion.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Configuracion;

public sealed class ConfiguracionConsultaService : IConfiguracionConsultaService
{
    private readonly RafitasGamesDbContext _context;

    public ConfiguracionConsultaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<ConfiguracionNegocioDto> ObtenerAsync(
        CancellationToken cancellationToken = default)
    {
        var ahora = DateTime.UtcNow;

        bool Vigente(DateTime desde, DateTime? hasta) =>
            desde <= ahora && (hasta == null || hasta >= ahora);

        var tarifas = await (
            from t in _context.Tarifas.AsNoTracking()
            join c in _context.TiposConsola on t.ClaveTipoConsola equals c.ClaveTipoConsola
            join s in _context.TiposServicio on t.ClaveTipoServicio equals s.ClaveTipoServicio
            where !t.Eliminado
            orderby c.Nombre, s.Nombre, t.VigenciaDesde descending
            select new
            {
                t.ClaveTarifa,
                TipoConsola = c.Nombre,
                TipoServicio = s.Nombre,
                t.Precio,
                t.VigenciaDesde,
                t.VigenciaHasta
            }).ToListAsync(cancellationToken);

        var promociones = await (
            from p in _context.Promociones.AsNoTracking()
            join c in _context.TiposConsola on p.ClaveTipoConsola equals c.ClaveTipoConsola
            where !p.Eliminado
            orderby c.Nombre, p.DuracionHoras, p.VigenciaDesde descending
            select new
            {
                p.ClavePromocion,
                TipoConsola = c.Nombre,
                p.DuracionHoras,
                p.Precio,
                p.VigenciaDesde,
                p.VigenciaHasta
            }).ToListAsync(cancellationToken);

        var controles = await _context.PreciosControlExtra
            .AsNoTracking()
            .Where(p => !p.Eliminado)
            .OrderByDescending(p => p.VigenciaDesde)
            .ToListAsync(cancellationToken);

        var articulos = await _context.TiposArticulo
            .AsNoTracking()
            .Where(a => !a.Eliminado)
            .OrderBy(a => a.Nombre)
            .ToListAsync(cancellationToken);

        return new ConfiguracionNegocioDto(
            tarifas.Select(t => new TarifaConfigDto(
                t.ClaveTarifa, t.TipoConsola, t.TipoServicio, t.Precio,
                t.VigenciaDesde, t.VigenciaHasta, Vigente(t.VigenciaDesde, t.VigenciaHasta))).ToList(),
            promociones.Select(p => new PromocionConfigDto(
                p.ClavePromocion, p.TipoConsola, p.DuracionHoras, p.Precio,
                p.VigenciaDesde, p.VigenciaHasta, Vigente(p.VigenciaDesde, p.VigenciaHasta))).ToList(),
            controles.Select(c => new ControlExtraConfigDto(
                c.ClavePrecioControlExtra, c.PrecioPorControl,
                c.VigenciaDesde, c.VigenciaHasta, Vigente(c.VigenciaDesde, c.VigenciaHasta))).ToList(),
            articulos.Select(a => new TipoArticuloConfigDto(a.ClaveTipoArticulo, a.Nombre)).ToList());
    }
}