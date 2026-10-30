using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Exceptions;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Caja;

public sealed class CajaService : ICajaService
{
    private const int LongitudMaximaMotivo = 200;

    private readonly RafitasGamesDbContext _context;

    public CajaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    // Datos de la pantalla Jornada / Caja.
    public async Task<ResumenCajaDto> ObtenerResumenAsync(
        CancellationToken cancellationToken = default)
    {
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta.");

        var totales = await CajaCalculos
            .CalcularTotalesAsync(_context, jornada, cancellationToken);

        var conteoInicial = await CajaCalculos.ObtenerConteoAsync(
            _context,
            jornada.ClaveJornada,
            CajaCalculos.TipoConteoInicial,
            cancellationToken);

        return new ResumenCajaDto(
            jornada.ClaveJornada,
            jornada.FechaHoraApertura,
            totales.FondoInicial,
            totales.CobrosEfectivo,
            totales.Transferencias,
            totales.TotalRetirado,
            totales.NumeroRetiros,
            totales.EfectivoEsperado,
            conteoInicial);
    }

    // Retiros de la jornada abierta.
    public async Task<IReadOnlyList<RetiroDto>> ObtenerRetirosAsync(
        CancellationToken cancellationToken = default)
    {
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta.");

        return await _context.Retiros
            .AsNoTracking()
            .Where(r => r.ClaveJornada == jornada.ClaveJornada && !r.Eliminado)
            .OrderBy(r => r.FechaHoraRetiro)
            .Select(r => new RetiroDto(
                r.ClaveRetiro,
                r.MontoRetirado,
                r.Motivo,
                r.FechaHoraRetiro))
            .ToListAsync(cancellationToken);
    }

    public async Task<RetiroDto> RegistrarRetiroAsync(
        RegistrarRetiroSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarRetiroConTransaccionAsync(
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new JornadaConflictoException(
                "Otra operación modificó la caja al mismo tiempo. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new JornadaConflictoException(
                "Conflicto al registrar el retiro. Intenta nuevamente.");
        }
    }

    private async Task<RetiroDto> RegistrarRetiroConTransaccionAsync(
        RegistrarRetiroSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        // 1. Validar los datos que envía la app.
        if (solicitud.MontoRetirado <= 0)
        {
            throw new ArgumentException(
                "El monto del retiro debe ser mayor a cero.");
        }

        var motivo = solicitud.Motivo?.Trim() ?? string.Empty;

        if (motivo.Length == 0)
        {
            throw new ArgumentException(
                "El motivo del retiro es obligatorio.");
        }

        if (motivo.Length > LongitudMaximaMotivo)
        {
            throw new ArgumentException(
                $"El motivo no puede tener más de {LongitudMaximaMotivo} caracteres.");
        }

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 2. Debe existir una jornada abierta.
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta.");

        // 3. No se puede retirar más efectivo del que hay en caja.
        var totales = await CajaCalculos
            .CalcularTotalesAsync(_context, jornada, cancellationToken);

        if (solicitud.MontoRetirado > totales.EfectivoEsperado)
        {
            throw new JornadaConflictoException(
                $"El retiro supera el efectivo disponible en caja (${totales.EfectivoEsperado:N2}).");
        }

        // 4. Guardar el retiro (fecha y hora automáticas).
        var retiro = new Retiro
        {
            ClaveJornada = jornada.ClaveJornada,
            MontoRetirado = solicitud.MontoRetirado,
            Motivo = motivo,
            FechaHoraRetiro = DateTime.UtcNow,
            Eliminado = false
        };

        _context.Retiros.Add(retiro);
        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return new RetiroDto(
            retiro.ClaveRetiro,
            retiro.MontoRetirado,
            retiro.Motivo,
            retiro.FechaHoraRetiro);
    }
}
