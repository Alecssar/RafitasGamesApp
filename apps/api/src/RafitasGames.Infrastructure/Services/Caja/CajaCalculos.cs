using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Caja;

// Totales de dinero de una jornada.
internal sealed record TotalesCaja(
    decimal FondoInicial,
    decimal CobrosEfectivo,
    decimal Transferencias,
    decimal TotalRetirado,
    int NumeroRetiros)
{
    // Las transferencias no forman parte del efectivo.
    public decimal EfectivoEsperado => FondoInicial + CobrosEfectivo - TotalRetirado;
}

// Cálculos compartidos por las pantallas de Caja
// (resumen, retiros, precorte y corte).
internal static class CajaCalculos
{
    public const string MetodoEfectivo = "Efectivo";
    public const string MetodoTransferencia = "Transferencia";
    public const string TipoConteoInicial = "Inicial";
    public const string TipoConteoFinal = "Final";

    public static async Task<Jornada?> ObtenerJornadaAbiertaAsync(
        RafitasGamesDbContext context,
        CancellationToken cancellationToken)
    {
        return await context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .OrderByDescending(j => j.FechaHoraApertura)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public static async Task<TotalesCaja> CalcularTotalesAsync(
        RafitasGamesDbContext context,
        Jornada jornada,
        CancellationToken cancellationToken)
    {
        var pagos = await context.Pagos
            .AsNoTracking()
            .Where(p => p.ClaveJornada == jornada.ClaveJornada && !p.Eliminado)
            .Select(p => new { p.MetodoPago, p.MontoPagado })
            .ToListAsync(cancellationToken);

        var retiros = await context.Retiros
            .AsNoTracking()
            .Where(r => r.ClaveJornada == jornada.ClaveJornada && !r.Eliminado)
            .Select(r => r.MontoRetirado)
            .ToListAsync(cancellationToken);

        var cobrosEfectivo = pagos
            .Where(p => p.MetodoPago == MetodoEfectivo)
            .Sum(p => p.MontoPagado);

        var transferencias = pagos
            .Where(p => p.MetodoPago == MetodoTransferencia)
            .Sum(p => p.MontoPagado);

        return new TotalesCaja(
            jornada.FondoInicial,
            cobrosEfectivo,
            transferencias,
            retiros.Sum(),
            retiros.Count);
    }

    public static async Task<IReadOnlyList<ConteoArticuloDetalleDto>> ObtenerConteoAsync(
        RafitasGamesDbContext context,
        int claveJornada,
        string tipoConteo,
        CancellationToken cancellationToken)
    {
        return await context.ConteosEquipo
            .AsNoTracking()
            .Where(c =>
                c.ClaveJornada == claveJornada &&
                c.TipoConteo == tipoConteo &&
                !c.Eliminado)
            .Join(
                context.TiposArticulo,
                conteo => conteo.ClaveTipoArticulo,
                tipo => tipo.ClaveTipoArticulo,
                (conteo, tipo) => new { conteo, tipo })
            .OrderBy(x => x.tipo.ClaveTipoArticulo)
            .Select(x => new ConteoArticuloDetalleDto(
                x.tipo.ClaveTipoArticulo,
                x.tipo.Nombre,
                x.conteo.Cantidad))
            .ToListAsync(cancellationToken);
    }
}
