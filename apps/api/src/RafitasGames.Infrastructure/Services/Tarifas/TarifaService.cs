using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Tarifas.Dtos;
using RafitasGames.Application.Features.Tarifas.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Tarifas;

// Tarifas y cargos. Un cambio NO modifica el precio anterior:
// se cierra su vigencia y se crea un registro nuevo para operaciones futuras.
// Así, las sesiones y desveladas ya registradas conservan su precio.
public sealed class TarifaService : ITarifaService
{
    private readonly RafitasGamesDbContext _context;

    public TarifaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<ConfiguracionTarifasDto> ObtenerVigentesAsync(
        CancellationToken cancellationToken = default)
    {
        var ahora = DateTime.UtcNow;

        var tarifas = await (
            from t in _context.Tarifas.AsNoTracking()
            join c in _context.TiposConsola on t.ClaveTipoConsola equals c.ClaveTipoConsola
            join s in _context.TiposServicio on t.ClaveTipoServicio equals s.ClaveTipoServicio
            where !t.Eliminado &&
                  t.VigenciaDesde <= ahora &&
                  (t.VigenciaHasta == null || t.VigenciaHasta >= ahora)
            orderby s.Nombre, c.Nombre, t.VigenciaDesde descending
            select new
            {
                t.ClaveTarifa,
                t.ClaveTipoConsola,
                t.ClaveTipoServicio,
                Consola = c.Nombre,
                Servicio = s.Nombre,
                t.Precio
            })
            .ToListAsync(cancellationToken);

        var promociones = await (
            from p in _context.Promociones.AsNoTracking()
            join c in _context.TiposConsola on p.ClaveTipoConsola equals c.ClaveTipoConsola
            where !p.Eliminado &&
                  p.VigenciaDesde <= ahora &&
                  (p.VigenciaHasta == null || p.VigenciaHasta >= ahora)
            orderby c.Nombre, p.DuracionHoras, p.VigenciaDesde descending
            select new
            {
                p.ClavePromocion,
                p.ClaveTipoConsola,
                p.DuracionHoras,
                Consola = c.Nombre,
                p.Precio
            })
            .ToListAsync(cancellationToken);

        var opciones = new List<TarifaOpcionDto>();

        // Si hay dos vigentes del mismo tipo, se toma la más reciente.
        foreach (var t in tarifas.GroupBy(x => new { x.ClaveTipoConsola, x.ClaveTipoServicio }).Select(g => g.First()))
        {
            var unidad = t.Servicio == "Desvelada" ? "persona" : "hora";
            opciones.Add(new TarifaOpcionDto(
                $"T{t.ClaveTarifa}",
                $"{t.Servicio} · {t.Consola} · por {unidad}",
                t.Precio));
        }

        foreach (var p in promociones.GroupBy(x => new { x.ClaveTipoConsola, x.DuracionHoras }).Select(g => g.First()))
        {
            opciones.Add(new TarifaOpcionDto(
                $"P{p.ClavePromocion}",
                $"Promoción · {p.Consola} · {p.DuracionHoras} h",
                p.Precio));
        }

        var precioControl = await _context.PreciosControlExtra
            .AsNoTracking()
            .Where(p => !p.Eliminado &&
                        p.VigenciaDesde <= ahora &&
                        (p.VigenciaHasta == null || p.VigenciaHasta >= ahora))
            .OrderByDescending(p => p.VigenciaDesde)
            .Select(p => (decimal?)p.PrecioPorControl)
            .FirstOrDefaultAsync(cancellationToken);

        return new ConfiguracionTarifasDto(opciones, precioControl);
    }

    public async Task<ConfiguracionTarifasDto> ActualizarAsync(
        ActualizarTarifasSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        var cambiaTarifa = !string.IsNullOrWhiteSpace(solicitud.ClaveTarifa);
        var cambiaControl = solicitud.NuevoPrecioControlExtra is not null;

        if (!cambiaTarifa && !cambiaControl)
        {
            throw new ArgumentException("Selecciona una tarifa o captura el cargo extra.");
        }

        if (cambiaTarifa && (solicitud.NuevoPrecio is null || solicitud.NuevoPrecio <= 0))
        {
            throw new ArgumentException("Captura un importe mayor a cero para la tarifa.");
        }

        if (cambiaControl && solicitud.NuevoPrecioControlExtra < 0)
        {
            throw new ArgumentException("El cargo extra no puede ser negativo.");
        }

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(cancellationToken);

        var ahora = DateTime.UtcNow;

        if (cambiaTarifa)
        {
            var clave = solicitud.ClaveTarifa!.Trim();
            var nuevoPrecio = solicitud.NuevoPrecio!.Value;

            if (clave.Length > 1 &&
                clave[0] == 'T' &&
                int.TryParse(clave[1..], out var claveTarifa))
            {
                await CambiarTarifaAsync(claveTarifa, nuevoPrecio, ahora, cancellationToken);
            }
            else if (clave.Length > 1 &&
                     clave[0] == 'P' &&
                     int.TryParse(clave[1..], out var clavePromocion))
            {
                await CambiarPromocionAsync(clavePromocion, nuevoPrecio, ahora, cancellationToken);
            }
            else
            {
                throw new ArgumentException("Tarifa seleccionada inválida.");
            }
        }

        if (cambiaControl)
        {
            var vigentes = await _context.PreciosControlExtra
                .Where(p => !p.Eliminado && p.VigenciaHasta == null)
                .ToListAsync(cancellationToken);

            foreach (var v in vigentes)
            {
                v.VigenciaHasta = ahora;
            }

            _context.PreciosControlExtra.Add(new PrecioControlExtra
            {
                PrecioPorControl = solicitud.NuevoPrecioControlExtra!.Value,
                VigenciaDesde = ahora,
                VigenciaHasta = null,
                FechaRegistro = ahora,
                Eliminado = false
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return await ObtenerVigentesAsync(cancellationToken);
    }

    private async Task CambiarTarifaAsync(
        int claveTarifa,
        decimal nuevoPrecio,
        DateTime ahora,
        CancellationToken cancellationToken)
    {
        var actual = await _context.Tarifas
            .FirstOrDefaultAsync(
                t => t.ClaveTarifa == claveTarifa && !t.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Tarifa no encontrada.");

        // Cerrar todas las vigentes del mismo tipo (consola + servicio).
        var vigentes = await _context.Tarifas
            .Where(t => !t.Eliminado &&
                        t.VigenciaHasta == null &&
                        t.ClaveTipoConsola == actual.ClaveTipoConsola &&
                        t.ClaveTipoServicio == actual.ClaveTipoServicio)
            .ToListAsync(cancellationToken);

        foreach (var v in vigentes)
        {
            v.VigenciaHasta = ahora;
        }

        _context.Tarifas.Add(new Tarifa
        {
            ClaveTipoConsola = actual.ClaveTipoConsola,
            ClaveTipoServicio = actual.ClaveTipoServicio,
            Precio = nuevoPrecio,
            VigenciaDesde = ahora,
            VigenciaHasta = null,
            FechaRegistro = ahora,
            Eliminado = false
        });
    }

    private async Task CambiarPromocionAsync(
        int clavePromocion,
        decimal nuevoPrecio,
        DateTime ahora,
        CancellationToken cancellationToken)
    {
        var actual = await _context.Promociones
            .FirstOrDefaultAsync(
                p => p.ClavePromocion == clavePromocion && !p.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Promoción no encontrada.");

        var vigentes = await _context.Promociones
            .Where(p => !p.Eliminado &&
                        p.VigenciaHasta == null &&
                        p.ClaveTipoConsola == actual.ClaveTipoConsola &&
                        p.DuracionHoras == actual.DuracionHoras)
            .ToListAsync(cancellationToken);

        foreach (var v in vigentes)
        {
            v.VigenciaHasta = ahora;
        }

        _context.Promociones.Add(new Promocion
        {
            ClaveTipoConsola = actual.ClaveTipoConsola,
            DuracionHoras = actual.DuracionHoras,
            Precio = nuevoPrecio,
            VigenciaDesde = ahora,
            VigenciaHasta = null,
            FechaRegistro = ahora,
            Eliminado = false
        });
    }
}
