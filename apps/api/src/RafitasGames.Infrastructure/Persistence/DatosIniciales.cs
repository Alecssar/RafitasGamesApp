using Microsoft.EntityFrameworkCore;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence;

/// <summary>
/// Carga opcional e idempotente de catalogos y datos para desarrollo local.
/// NO ejecutar automaticamente en produccion.
/// </summary>
public static class DatosIniciales
{
    public static async Task CargarAsync(
        RafitasGamesDbContext db,
        CancellationToken cancellationToken = default)
    {
        var ahora = DateTime.UtcNow;

        // 1. Catalogos confirmados por el Documento Maestro.
        foreach (var nombre in new[] { "Xbox Series S", "Xbox Series X" })
        {
            if (!await db.TiposConsola.AnyAsync(x => x.Nombre == nombre, cancellationToken))
            {
                db.TiposConsola.Add(new TipoConsola
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        foreach (var nombre in new[] { "Disponible", "Ocupada", "Apartada", "Pausada" })
        {
            if (!await db.EstadosConsola.AnyAsync(x => x.Nombre == nombre, cancellationToken))
            {
                db.EstadosConsola.Add(new EstadoConsola
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        // Nombres tecnicos para las tarifas: no agregan modalidades de negocio.
        foreach (var nombre in new[] { "Juego por hora", "Desvelada" })
        {
            if (!await db.TiposServicio.AnyAsync(x => x.Nombre == nombre, cancellationToken))
            {
                db.TiposServicio.Add(new TipoServicio
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        // Articulos controlados mencionados en los requerimientos.
        foreach (var nombre in new[]
        {
            "Controles", "Headsets Astro A10", "Cables", "Pilas", "Cargadores"
        })
        {
            if (!await db.TiposArticulo.AnyAsync(x => x.Nombre == nombre, cancellationToken))
            {
                db.TiposArticulo.Add(new TipoArticulo
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        await db.SaveChangesAsync(cancellationToken);

        // 2. Tarifas iniciales confirmadas; se conservan intactas si ya existen.
        var seriesS = await db.TiposConsola.SingleAsync(
            x => x.Nombre == "Xbox Series S", cancellationToken);
        var seriesX = await db.TiposConsola.SingleAsync(
            x => x.Nombre == "Xbox Series X", cancellationToken);
        var juegoPorHora = await db.TiposServicio.SingleAsync(
            x => x.Nombre == "Juego por hora", cancellationToken);
        var desvelada = await db.TiposServicio.SingleAsync(
            x => x.Nombre == "Desvelada", cancellationToken);

        await AgregarTarifaSiFaltaAsync(db, seriesS.ClaveTipoConsola,
            juegoPorHora.ClaveTipoServicio, 16m, ahora, cancellationToken);
        await AgregarTarifaSiFaltaAsync(db, seriesX.ClaveTipoConsola,
            juegoPorHora.ClaveTipoServicio, 19m, ahora, cancellationToken);
        await AgregarTarifaSiFaltaAsync(db, seriesS.ClaveTipoConsola,
            desvelada.ClaveTipoServicio, 120m, ahora, cancellationToken);
        await AgregarTarifaSiFaltaAsync(db, seriesX.ClaveTipoConsola,
            desvelada.ClaveTipoServicio, 150m, ahora, cancellationToken);

        await AgregarPromocionSiFaltaAsync(db, seriesS.ClaveTipoConsola,
            3, 40m, ahora, cancellationToken);
        await AgregarPromocionSiFaltaAsync(db, seriesS.ClaveTipoConsola,
            5, 60m, ahora, cancellationToken);

        if (!await db.PreciosControlExtra.AnyAsync(cancellationToken))
        {
            db.PreciosControlExtra.Add(new PrecioControlExtra
            {
                PrecioPorControl = 5m,
                VigenciaDesde = ahora,
                VigenciaHasta = null,
                FechaRegistro = ahora,
                Eliminado = false
            });
        }

        await db.SaveChangesAsync(cancellationToken);

        // 3. Datos FICTICIOS de desarrollo: 13 Series S, numeradas 1 a 13.
        // En el negocio hay 13 consolas reales, pero su distribucion S/X es desconocida.
        // Si ya existe alguna consola, no se sobrescribe el inventario.
        if (!await db.Consolas.AnyAsync(cancellationToken))
        {
            var disponible = await db.EstadosConsola.SingleAsync(
                x => x.Nombre == "Disponible", cancellationToken);

            for (var numero = 1; numero <= 13; numero++)
            {
                db.Consolas.Add(new Consola
                {
                    ClaveTipoConsola = seriesS.ClaveTipoConsola,
                    ClaveEstadoConsola = disponible.ClaveEstadoConsola,
                    NumeroConsola = numero,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }

            await db.SaveChangesAsync(cancellationToken);
        }
    }

    private static async Task AgregarTarifaSiFaltaAsync(
        RafitasGamesDbContext db,
        int claveTipoConsola,
        int claveTipoServicio,
        decimal precio,
        DateTime ahora,
        CancellationToken cancellationToken)
    {
        var existe = await db.Tarifas.AnyAsync(x =>
            x.ClaveTipoConsola == claveTipoConsola &&
            x.ClaveTipoServicio == claveTipoServicio, cancellationToken);

        if (existe) return;

        db.Tarifas.Add(new Tarifa
        {
            ClaveTipoConsola = claveTipoConsola,
            ClaveTipoServicio = claveTipoServicio,
            Precio = precio,
            VigenciaDesde = ahora,
            VigenciaHasta = null,
            FechaRegistro = ahora,
            Eliminado = false
        });
    }

    private static async Task AgregarPromocionSiFaltaAsync(
        RafitasGamesDbContext db,
        int claveTipoConsola,
        int duracionHoras,
        decimal precio,
        DateTime ahora,
        CancellationToken cancellationToken)
    {
        var existe = await db.Promociones.AnyAsync(x =>
            x.ClaveTipoConsola == claveTipoConsola &&
            x.DuracionHoras == duracionHoras, cancellationToken);

        if (existe) return;

        db.Promociones.Add(new Promocion
        {
            ClaveTipoConsola = claveTipoConsola,
            DuracionHoras = duracionHoras,
            Precio = precio,
            VigenciaDesde = ahora,
            VigenciaHasta = null,
            FechaRegistro = ahora,
            Eliminado = false
        });
    }
}
