using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Jornadas.Dtos;
using RafitasGames.Application.Features.Jornadas.Exceptions;
using RafitasGames.Application.Features.Jornadas.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Jornadas;

public sealed class JornadaService : IJornadaService
{
    private const string TipoConteoInicial = "Inicial";

    private readonly RafitasGamesDbContext _context;

    public JornadaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    // Devuelve la jornada abierta, o null si no hay ninguna.
    public async Task<JornadaDto?> ObtenerActualAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .OrderByDescending(j => j.FechaHoraApertura)
            .Select(j => new JornadaDto(
                j.ClaveJornada,
                j.FechaHoraApertura,
                j.FechaHoraCierre,
                j.FondoInicial,
                true))
            .FirstOrDefaultAsync(cancellationToken);
    }

    // Artículos activos del catálogo (para el conteo inicial).
    public async Task<IReadOnlyList<ArticuloDto>> ObtenerArticulosAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.TiposArticulo
            .AsNoTracking()
            .Where(t => !t.Eliminado)
            .OrderBy(t => t.ClaveTipoArticulo)
            .Select(t => new ArticuloDto(t.ClaveTipoArticulo, t.Nombre))
            .ToListAsync(cancellationToken);
    }

    public async Task<JornadaDto> AbrirAsync(
        AbrirJornadaSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await AbrirConTransaccionAsync(
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new JornadaConflictoException(
                "Otra operación abrió una jornada al mismo tiempo. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new JornadaConflictoException(
                "Conflicto al abrir la jornada. Intenta nuevamente.");
        }
    }

    private async Task<JornadaDto> AbrirConTransaccionAsync(
        AbrirJornadaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        // 1. Validar los datos que envía la app.
        if (solicitud.FondoInicial <= 0)
        {
            throw new ArgumentException(
                "El fondo inicial es obligatorio y debe ser mayor a cero.");
        }

        var conteo = solicitud.ConteoInicial ?? Array.Empty<ConteoArticuloDto>();

        if (conteo.Count == 0)
        {
            throw new ArgumentException(
                "El conteo inicial de artículos es obligatorio.");
        }

        if (conteo.Any(c => c.Cantidad < 0))
        {
            throw new ArgumentException(
                "Las cantidades del conteo no pueden ser negativas.");
        }

        if (conteo.Select(c => c.ClaveTipoArticulo).Distinct().Count() != conteo.Count)
        {
            throw new ArgumentException(
                "Un artículo aparece más de una vez en el conteo.");
        }

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 2. Solo puede haber una jornada abierta.
        var hayJornadaAbierta = await _context.Jornadas
            .AnyAsync(
                j => !j.Eliminado && j.FechaHoraCierre == null,
                cancellationToken);

        if (hayJornadaAbierta)
        {
            throw new JornadaConflictoException(
                "Ya existe una jornada abierta. Ciérrala antes de abrir otra.");
        }

        // 3. Revisar que el conteo coincida con el catálogo de artículos.
        var articulosActivos = await _context.TiposArticulo
            .AsNoTracking()
            .Where(t => !t.Eliminado)
            .Select(t => t.ClaveTipoArticulo)
            .ToListAsync(cancellationToken);

        var desconocido = conteo
            .FirstOrDefault(c => !articulosActivos.Contains(c.ClaveTipoArticulo));

        if (desconocido is not null)
        {
            throw new KeyNotFoundException(
                $"No existe el tipo de artículo {desconocido.ClaveTipoArticulo}.");
        }

        var faltantes = articulosActivos
            .Except(conteo.Select(c => c.ClaveTipoArticulo))
            .Any();

        if (faltantes)
        {
            throw new ArgumentException(
                "Falta capturar el conteo de algunos artículos del catálogo.");
        }

        // 4. Guardar la jornada (fecha y hora automáticas).
        var ahora = DateTime.UtcNow;

        var jornada = new Jornada
        {
            FechaHoraApertura = ahora,
            FechaHoraCierre = null,
            FondoInicial = solicitud.FondoInicial,
            Eliminado = false
        };

        _context.Jornadas.Add(jornada);
        await _context.SaveChangesAsync(cancellationToken);

        // 5. Guardar el conteo inicial ligado a la jornada.
        foreach (var fila in conteo)
        {
            _context.ConteosEquipo.Add(new ConteoEquipo
            {
                ClaveJornada = jornada.ClaveJornada,
                ClaveTipoArticulo = fila.ClaveTipoArticulo,
                Cantidad = fila.Cantidad,
                TipoConteo = TipoConteoInicial,
                FechaRegistro = ahora,
                Eliminado = false
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return new JornadaDto(
            jornada.ClaveJornada,
            jornada.FechaHoraApertura,
            jornada.FechaHoraCierre,
            jornada.FondoInicial,
            true);
    }
}