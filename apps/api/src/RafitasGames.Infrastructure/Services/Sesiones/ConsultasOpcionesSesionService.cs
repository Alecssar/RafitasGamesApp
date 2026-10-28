
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class ConsultaOpcionesSesionService
    : IConsultaOpcionesSesionService
{
    private readonly RafitasGamesDbContext _context;

    public ConsultaOpcionesSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<OpcionSesionDto>> ObtenerOpcionesAsync(
        int claveConsola,
        CancellationToken cancellationToken = default)
    {
        if (claveConsola <= 0)
            throw new ArgumentException("Consola inválida.");

        var ahora = DateTime.UtcNow;

        var consola = await _context.Consolas
            .AsNoTracking()
            .Where(c => c.ClaveConsola == claveConsola &&
                        !c.Eliminado)
            .Join(
                _context.EstadosConsola.Where(e => !e.Eliminado),
                c => c.ClaveEstadoConsola,
                e => e.ClaveEstadoConsola,
                (c, e) => new
                {
                    c.ClaveTipoConsola,
                    Estado = e.Nombre
                })
            .SingleOrDefaultAsync(cancellationToken);

        if (consola is null)
            throw new KeyNotFoundException("Consola no encontrada.");

        if (consola.Estado != "Disponible")
            throw new CotizacionConflictoException(
                "La consola no está disponible.");

        var tarifa = await _context.Tarifas
            .AsNoTracking()
            .Where(t => !t.Eliminado &&
                        t.ClaveTipoConsola == consola.ClaveTipoConsola &&
                        t.VigenciaDesde <= ahora &&
                        (t.VigenciaHasta == null ||
                         t.VigenciaHasta >= ahora))
            .Join(
                _context.TiposServicio.Where(s =>
                    !s.Eliminado && s.Nombre == "Juego por hora"),
                t => t.ClaveTipoServicio,
                s => s.ClaveTipoServicio,
                (t, s) => new
                {
                    t.ClaveTarifa,
                    t.Precio,
                    t.VigenciaDesde
                })
            .OrderByDescending(t => t.VigenciaDesde)
            .ThenByDescending(t => t.ClaveTarifa)
            .FirstOrDefaultAsync(cancellationToken);

        var opciones = new List<OpcionSesionDto>();

        if (tarifa is not null)
        {
            foreach (int horas in new[] { 1, 2, 3, 4, 5 })
            {
                decimal precio = tarifa.Precio * horas;

                opciones.Add(new OpcionSesionDto(
                    "Fijo",
                    $"{horas} {(horas == 1 ? "hora" : "horas")} - ${precio:0.00}",
                    horas * 60,
                    tarifa.ClaveTarifa,
                    null,
                    precio,
                    tarifa.Precio
                ));
            }
        }

        var promociones = await _context.Promociones
            .AsNoTracking()
            .Where(p => !p.Eliminado &&
                        p.ClaveTipoConsola == consola.ClaveTipoConsola &&
                        p.VigenciaDesde <= ahora &&
                        (p.VigenciaHasta == null ||
                         p.VigenciaHasta >= ahora))
            .OrderBy(p => p.DuracionHoras)
            .ThenBy(p => p.ClavePromocion)
            .Select(p => new
            {
                p.ClavePromocion,
                p.DuracionHoras,
                p.Precio
            })
            .ToListAsync(cancellationToken);

        foreach (var promocion in promociones)
        {
            opciones.Add(new OpcionSesionDto(
                "Promoción",
                $"{promocion.DuracionHoras} horas - ${promocion.Precio:0.00}",
                checked(promocion.DuracionHoras * 60),
                null,
                promocion.ClavePromocion,
                promocion.Precio,
                null
            ));
        }

        if (tarifa is not null)
        {
            opciones.Add(new OpcionSesionDto(
                "Abierto",
                $"Tiempo abierto - ${tarifa.Precio:0.00} por hora",
                null,
                tarifa.ClaveTarifa,
                null,
                null,
                tarifa.Precio
            ));
        }

        if (opciones.Count == 0)
            throw new CotizacionConflictoException(
                "No existen opciones vigentes para esta consola.");

        return opciones;
    }
}
