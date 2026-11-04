
using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Configuracion.Dtos;
using RafitasGames.Application.Features.Configuracion.Exceptions;
using RafitasGames.Application.Features.Configuracion.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Configuracion;

public sealed class PromocionAdminService : IPromocionAdminService
{
    private readonly RafitasGamesDbContext _context;

    public PromocionAdminService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    // Consultar todas las promociones registradas.
    public async Task<IReadOnlyList<PromocionConfigDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default)
    {
        var promociones = await (
            from p in _context.Promociones.AsNoTracking()
            join t in _context.TiposConsola.AsNoTracking()
                on p.ClaveTipoConsola equals t.ClaveTipoConsola
            where !p.Eliminado && !t.Eliminado
            orderby p.VigenciaDesde descending
            select new
            {
                Promocion = p,
                TipoConsola = t.Nombre
            })
            .ToListAsync(cancellationToken);

        return promociones
            .Select(x => Mapear(x.Promocion, x.TipoConsola))
            .ToList();
    }

    public async Task<IReadOnlyList<TipoConsolaOpcionDto>> ObtenerTiposConsolaAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.TiposConsola
            .AsNoTracking()
            .Where(t => !t.Eliminado)
            .OrderBy(t => t.Nombre)
            .Select(t => new TipoConsolaOpcionDto(t.ClaveTipoConsola, t.Nombre))
            .ToListAsync(cancellationToken);
    }

    public Task<PromocionConfigDto> CrearAsync(
        GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
        => ConReintentoAsync(async () =>
        {
            var (desde, hasta) = Validar(solicitud);

            await using var transaccion = await _context.Database
                .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

            var tipo = await ObtenerNombreTipoAsync(
                solicitud.ClaveTipoConsola, cancellationToken);

            await ValidarSinTraslapeAsync(
                solicitud.ClaveTipoConsola,
                solicitud.DuracionHoras,
                desde,
                hasta,
                0,
                cancellationToken);

            var promocion = Nueva(solicitud, desde, hasta);
            _context.Promociones.Add(promocion);

            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            return Mapear(promocion, tipo);
        });

    public Task<PromocionConfigDto> ReemplazarAsync(
        int clavePromocion,
        GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
        => ConReintentoAsync(async () =>
        {
            if (clavePromocion <= 0)
                throw new ArgumentException("Promoción inválida.");

            var (desde, hasta) = Validar(solicitud);

            await using var transaccion = await _context.Database
                .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

            var anterior = await _context.Promociones
                .FirstOrDefaultAsync(
                    p => p.ClavePromocion == clavePromocion && !p.Eliminado,
                    cancellationToken);

            if (anterior is null)
                throw new KeyNotFoundException("Promoción no encontrada.");

            var tipo = await ObtenerNombreTipoAsync(
                solicitud.ClaveTipoConsola, cancellationToken);

            // La anterior termina cuando empieza la nueva.
            // Si todavía no había empezado, se descarta.
            if (anterior.VigenciaDesde >= desde)
                anterior.Eliminado = true;
            else if (anterior.VigenciaHasta == null || anterior.VigenciaHasta > desde)
                anterior.VigenciaHasta = desde;

            await ValidarSinTraslapeAsync(
                solicitud.ClaveTipoConsola,
                solicitud.DuracionHoras,
                desde,
                hasta,
                anterior.ClavePromocion,
                cancellationToken);

            var promocion = Nueva(solicitud, desde, hasta);
            _context.Promociones.Add(promocion);

            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            return Mapear(promocion, tipo);
        });

    public Task<PromocionConfigDto> TerminarAsync(
        int clavePromocion,
        CancellationToken cancellationToken = default)
        => ConReintentoAsync(async () =>
        {
            if (clavePromocion <= 0)
                throw new ArgumentException("Promoción inválida.");

            await using var transaccion = await _context.Database
                .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

            var promocion = await _context.Promociones
                .FirstOrDefaultAsync(
                    p => p.ClavePromocion == clavePromocion && !p.Eliminado,
                    cancellationToken);

            if (promocion is null)
                throw new KeyNotFoundException("Promoción no encontrada.");

            var ahora = DateTime.UtcNow;

            if (promocion.VigenciaHasta != null && promocion.VigenciaHasta <= ahora)
                throw new ConfiguracionConflictoException("La promoción ya terminó.");

            if (promocion.VigenciaDesde > ahora)
                promocion.Eliminado = true;
            else
                promocion.VigenciaHasta = ahora;

            var tipo = await ObtenerNombreTipoAsync(
                promocion.ClaveTipoConsola, cancellationToken);

            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            return Mapear(promocion, tipo);
        });

    private static (DateTime Desde, DateTime? Hasta) Validar(
        GuardarPromocionSolicitudDto solicitud)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        if (solicitud.ClaveTipoConsola <= 0)
            throw new ArgumentException("Selecciona el tipo de consola.");

        if (solicitud.DuracionHoras is < 1 or > 24)
            throw new ArgumentException("La duración debe ser de 1 a 24 horas.");

        if (solicitud.Precio <= 0 ||
            decimal.Round(solicitud.Precio, 2) != solicitud.Precio)
        {
            throw new ArgumentException(
                "El precio debe ser mayor a cero y tener máximo dos decimales.");
        }

        var ahora = DateTime.UtcNow;
        DateTime desde;

        if (solicitud.VigenciaDesde is null)
        {
            desde = ahora;
        }
        else
        {
            if (solicitud.VigenciaDesde.Value.Kind == DateTimeKind.Unspecified)
                throw new ArgumentException(
                    "Las fechas deben incluir zona horaria (por ejemplo, terminar en Z).");

            desde = solicitud.VigenciaDesde.Value.ToUniversalTime();

            if (desde < ahora.AddMinutes(-1))
                throw new ArgumentException("La vigencia no puede iniciar en el pasado.");
        }

        DateTime? hasta = null;

        if (solicitud.VigenciaHasta is not null)
        {
            if (solicitud.VigenciaHasta.Value.Kind == DateTimeKind.Unspecified)
                throw new ArgumentException(
                    "Las fechas deben incluir zona horaria (por ejemplo, terminar en Z).");

            hasta = solicitud.VigenciaHasta.Value.ToUniversalTime();

            if (hasta <= desde)
                throw new ArgumentException(
                    "La vigencia debe terminar después de iniciar.");
        }

        return (desde, hasta);
    }

    private async Task ValidarSinTraslapeAsync(
        int claveTipoConsola,
        int duracionHoras,
        DateTime desde,
        DateTime? hasta,
        int excluirClavePromocion,
        CancellationToken cancellationToken)
    {
        var existe = await _context.Promociones
            .AsNoTracking()
            .AnyAsync(p =>
                !p.Eliminado &&
                p.ClavePromocion != excluirClavePromocion &&
                p.ClaveTipoConsola == claveTipoConsola &&
                p.DuracionHoras == duracionHoras &&
                (hasta == null || p.VigenciaDesde < hasta) &&
                (p.VigenciaHasta == null || p.VigenciaHasta > desde),
                cancellationToken);

        if (existe)
            throw new ConfiguracionConflictoException(
                "Ya existe una promoción de esa duración para ese tipo de consola en esas fechas.");
    }

    private async Task<string> ObtenerNombreTipoAsync(
        int claveTipoConsola,
        CancellationToken cancellationToken)
    {
        var nombre = await _context.TiposConsola
            .AsNoTracking()
            .Where(t => t.ClaveTipoConsola == claveTipoConsola && !t.Eliminado)
            .Select(t => t.Nombre)
            .SingleOrDefaultAsync(cancellationToken);

        return nombre ?? throw new KeyNotFoundException(
            "Tipo de consola no encontrado.");
    }

    private static Promocion Nueva(
        GuardarPromocionSolicitudDto solicitud,
        DateTime desde,
        DateTime? hasta)
        => new()
        {
            ClaveTipoConsola = solicitud.ClaveTipoConsola,
            DuracionHoras = solicitud.DuracionHoras,
            Precio = solicitud.Precio,
            VigenciaDesde = desde,
            VigenciaHasta = hasta,
            FechaRegistro = DateTime.UtcNow,
            Eliminado = false
        };

    private static PromocionConfigDto Mapear(
        Promocion p,
        string tipoConsola)
    {
        var ahora = DateTime.UtcNow;

        return new PromocionConfigDto(
            p.ClavePromocion,
            tipoConsola,
            p.DuracionHoras,
            p.Precio,
            p.VigenciaDesde,
            p.VigenciaHasta,
            !p.Eliminado &&
            p.VigenciaDesde <= ahora &&
            (p.VigenciaHasta == null || p.VigenciaHasta >= ahora));
    }

    private static bool EsConcurrencia(PostgresException ex) =>
        ex.SqlState == PostgresErrorCodes.SerializationFailure ||
        ex.SqlState == PostgresErrorCodes.DeadlockDetected;

    private static async Task<T> ConReintentoAsync<T>(
        Func<Task<T>> operacion)
    {
        try
        {
            return await operacion();
        }
        catch (PostgresException ex) when (EsConcurrencia(ex))
        {
            throw new ConfiguracionConflictoException(
                "Otra operación modificó los datos. Intenta nuevamente.");
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is PostgresException pg && EsConcurrencia(pg))
        {
            throw new ConfiguracionConflictoException(
                "Conflicto de concurrencia al guardar la promoción.");
        }
    }
}
