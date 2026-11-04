using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

public sealed class ConfirmacionDesveladaService : IConfirmacionDesveladaService
{
    private const string EstadoPendiente = "Pendiente";
    private const string EstadoConfirmada = "Confirmada";

    private readonly RafitasGamesDbContext _context;

    public ConfirmacionDesveladaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<ConfirmarDesveladaRespuestaDto> ConfirmarAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await ConfirmarConTransaccionAsync(claveDesvelada, cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new DesveladaConflictoException(
                "Otra operación modificó los datos. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new DesveladaConflictoException(
                "Conflicto de concurrencia al confirmar la desvelada.");
        }
    }

    private async Task<ConfirmarDesveladaRespuestaDto> ConfirmarConTransaccionAsync(
        int claveDesvelada,
        CancellationToken cancellationToken)
    {
        if (claveDesvelada <= 0)
            throw new ArgumentException("Desvelada inválida.");

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        var desvelada = await _context.Desveladas
            .FirstOrDefaultAsync(
                d => d.ClaveDesvelada == claveDesvelada && !d.Eliminado,
                cancellationToken);

        if (desvelada is null)
            throw new KeyNotFoundException("Desvelada no encontrada.");

        if (desvelada.EstadoDesvelada == EstadoConfirmada)
            throw new DesveladaConflictoException("La desvelada ya está confirmada.");

        if (desvelada.EstadoDesvelada != EstadoPendiente)
            throw new DesveladaConflictoException(
                $"La desvelada está en estado '{desvelada.EstadoDesvelada}' y no se puede confirmar.");

        var detalles = await _context.DetallesDesvelada
            .AsNoTracking()
            .Where(x => x.ClaveDesvelada == claveDesvelada && !x.Eliminado)
            .ToListAsync(cancellationToken);

        var total = detalles.Sum(x => x.CantidadPersonas * x.PrecioPorPersonaAplicado);

        if (total <= 0)
            throw new DesveladaConflictoException(
                "La desvelada no tiene consolas registradas.");

        // Cuentan todos los pagos, incluidas las transferencias pendientes de verificar.
        var pagado = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.ClaveDesvelada == claveDesvelada && !p.Eliminado)
            .SumAsync(p => p.MontoPagado, cancellationToken);

        var anticipoMinimo = Math.Ceiling(
            total * CotizacionDesveladaService.PorcentajeAnticipo);

        if (pagado < anticipoMinimo)
            throw new DesveladaConflictoException(
                "Falta alcanzar el anticipo mínimo de " +
                anticipoMinimo.ToString("0.00", CultureInfo.InvariantCulture) +
                " (pagado: " + pagado.ToString("0.00", CultureInfo.InvariantCulture) + ").");

        var inicioUtc = DateTime.SpecifyKind(desvelada.FechaHoraProgramada, DateTimeKind.Utc);
        var claves = detalles.Select(x => x.ClaveConsola).Distinct().ToList();

        var enConflicto = await ConflictoConsolasDesvelada.ObtenerConsolasEnConflictoAsync(
            _context, claves, inicioUtc, claveDesvelada, cancellationToken);

        if (enConflicto.Count > 0)
        {
            var numeros = await _context.Consolas
                .AsNoTracking()
                .Where(c => enConflicto.Contains(c.ClaveConsola))
                .OrderBy(c => c.NumeroConsola)
                .Select(c => c.NumeroConsola)
                .ToListAsync(cancellationToken);

            throw new DesveladaConflictoException(
                $"Consolas con otra desvelada confirmada en ese horario: {string.Join(", ", numeros)}.");
        }

        desvelada.EstadoDesvelada = EstadoConfirmada;

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return new ConfirmarDesveladaRespuestaDto(
            desvelada.ClaveDesvelada,
            desvelada.EstadoDesvelada,
            total,
            anticipoMinimo,
            pagado,
            total - pagado);
    }
}