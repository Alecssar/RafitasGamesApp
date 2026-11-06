using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

public sealed class DesveladaConsultaService : IDesveladaConsultaService
{
    private readonly RafitasGamesDbContext _context;

    public DesveladaConsultaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<DesveladaResumenDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default)
    {
        // Solo las desveladas de la jornada abierta (y las de la noche anterior,
        // que siguen en curso hasta la mañana). Sin caja abierta, ninguna.
        var jornada = await JornadaActual.ObtenerAbiertaAsync(_context, cancellationToken);
        if (jornada is null)
            return Array.Empty<DesveladaResumenDto>();
        var desde = JornadaActual.InicioDelDiaUtc(jornada).AddDays(-1);

        var desveladas = await _context.Desveladas
            .AsNoTracking()
            .Where(d => !d.Eliminado && d.FechaHoraProgramada >= desde)
            .OrderBy(d => d.FechaHoraProgramada)
            .ToListAsync(cancellationToken);

        var ids = desveladas.Select(d => d.ClaveDesvelada).ToList();

        var detalles = await _context.DetallesDesvelada
            .AsNoTracking()
            .Where(x => !x.Eliminado && ids.Contains(x.ClaveDesvelada))
            .ToListAsync(cancellationToken);

        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => !p.Eliminado
                && p.ClaveDesvelada != null
                && ids.Contains(p.ClaveDesvelada.Value))
            .ToListAsync(cancellationToken);

        return desveladas
            .Select(d =>
            {
                var suyos = detalles
                    .Where(x => x.ClaveDesvelada == d.ClaveDesvelada)
                    .ToList();

                var total = suyos.Sum(x => x.CantidadPersonas * x.PrecioPorPersonaAplicado);

                // PENDIENTE DE DECIDIR CON EL GRUPO: por ahora cuenta todos los pagos,
                // incluidas las transferencias aún sin verificar por el Dueño.
                var pagado = pagos
                    .Where(p => p.ClaveDesvelada == d.ClaveDesvelada)
                    .Sum(p => p.MontoPagado);

                return new DesveladaResumenDto(
                    d.ClaveDesvelada,
                    d.NombreCliente,
                    d.TelefonoCliente,
                    d.FechaHoraProgramada,
                    d.EstadoDesvelada,
                    suyos.Count,
                    suyos.Sum(x => x.CantidadPersonas),
                    total,
                    pagado,
                    Math.Max(0m, total - pagado));
            })
            .ToList();
    }

    public async Task<DesveladaDetalleDto?> ObtenerPorIdAsync(
        int claveDesvelada,
        CancellationToken cancellationToken = default)
    {
        var desvelada = await _context.Desveladas
            .AsNoTracking()
            .FirstOrDefaultAsync(
                d => d.ClaveDesvelada == claveDesvelada && !d.Eliminado,
                cancellationToken);

        if (desvelada is null)
        {
            return null;
        }

        var consolas = await _context.DetallesDesvelada
            .AsNoTracking()
            .Where(x => x.ClaveDesvelada == claveDesvelada && !x.Eliminado)
            .Join(
                _context.Consolas,
                detalle => detalle.ClaveConsola,
                consola => consola.ClaveConsola,
                (detalle, consola) => new { detalle, consola }
            )
            .Join(
                _context.TiposConsola,
                resultado => resultado.consola.ClaveTipoConsola,
                tipo => tipo.ClaveTipoConsola,
                (resultado, tipo) => new { resultado.detalle, resultado.consola, tipo }
            )
            .OrderBy(resultado => resultado.consola.NumeroConsola)
            .Select(resultado => new DesveladaConsolaDto(
                resultado.consola.ClaveConsola,
                resultado.consola.NumeroConsola,
                resultado.tipo.Nombre,
                resultado.detalle.CantidadPersonas,
                resultado.detalle.PrecioPorPersonaAplicado,
                resultado.detalle.CantidadPersonas * resultado.detalle.PrecioPorPersonaAplicado
            ))
            .ToListAsync(cancellationToken);

        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => p.ClaveDesvelada == claveDesvelada && !p.Eliminado)
            .OrderBy(p => p.FechaHoraPago)
            .Select(p => new DesveladaPagoDto(
                p.ClavePago,
                p.MontoPagado,
                p.MetodoPago,
                p.EstadoVerificacionTransferencia,
                p.FechaHoraPago
            ))
            .ToListAsync(cancellationToken);

        var total = consolas.Sum(c => c.Subtotal);
        var pagado = pagos.Sum(p => p.MontoPagado);
        var anticipoMinimo = Math.Ceiling(total * CotizacionDesveladaService.PorcentajeAnticipo);

        return new DesveladaDetalleDto(
            desvelada.ClaveDesvelada,
            desvelada.NombreCliente,
            desvelada.TelefonoCliente,
            desvelada.FechaHoraProgramada,
            desvelada.EstadoDesvelada,
            total,
            pagado,
            Math.Max(0m, total - pagado),
            anticipoMinimo,
            pagado >= anticipoMinimo,
            consolas,
            pagos);
    }
}