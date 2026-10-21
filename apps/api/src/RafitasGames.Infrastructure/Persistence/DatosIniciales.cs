
using Microsoft.EntityFrameworkCore;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence;

public static class DatosIniciales
{
    public static async Task CargarAsync(RafitasGamesDbContext db)
    {
        var ahora = DateTime.UtcNow;

        // Tipos de consola
        foreach (var nombre in new[] { "Xbox Series S", "Xbox Series X" })
        {
            if (!await db.Set<TipoConsola>().AnyAsync(x => x.Nombre == nombre))
            {
                db.Set<TipoConsola>().Add(new TipoConsola
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        // Estados de consola
        foreach (var nombre in new[] { "Disponible", "Ocupada", "Apartada", "Pausada" })
        {
            if (!await db.Set<EstadoConsola>().AnyAsync(x => x.Nombre == nombre))
            {
                db.Set<EstadoConsola>().Add(new EstadoConsola
                {
                    Nombre = nombre,
                    FechaRegistro = ahora,
                    Eliminado = false
                });
            }
        }

        await db.SaveChangesAsync();

        // Obtener claves de los catálogos
        var tipoSeriesS = await db.Set<TipoConsola>()
            .SingleAsync(x => x.Nombre == "Xbox Series S");

        var disponible = await db.Set<EstadoConsola>()
            .SingleAsync(x => x.Nombre == "Disponible");

        // Cargar las 13 consolas solamente si aún no existe inventario
        if (await db.Set<Consola>().AnyAsync())
            return;

        for (int numero = 1; numero <= 13; numero++)
        {
            db.Set<Consola>().Add(new Consola
            {
                ClaveTipoConsola = tipoSeriesS.ClaveTipoConsola,
                ClaveEstadoConsola = disponible.ClaveEstadoConsola,
                NumeroConsola = numero,
                FechaRegistro = ahora,
                Eliminado = false
            });
        }

        await db.SaveChangesAsync();
    }
}
