//ConsolasConsultaService
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Consolas.Dtos;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Infrastructure.Services.Desveladas;

namespace RafitasGames.Infrastructure.Services.Consolas;

public sealed class ConsolasConsultaService : IConsolaConsultaService
{
    private readonly RafitasGamesDbContext _context;

    public ConsolasConsultaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<ConsolasDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default)
    {
        // Antes de mostrar el estado, se liberan las desveladas que ya terminaron (9:00 / domingo 12:00).
        await LiberacionDesveladas.LiberarVencidasAsync(_context, cancellationToken);

        return await _context.Consolas
            .AsNoTracking()
            .Where(consola => !consola.Eliminado)
            .Join(
                _context.TiposConsola,
                consola => consola.ClaveTipoConsola,
                tipo => tipo.ClaveTipoConsola,
                (consola, tipo) => new { consola, tipo }
            )
            .Join(
                _context.EstadosConsola,
                resultado => resultado.consola.ClaveEstadoConsola,
                estado => estado.ClaveEstadoConsola,
                (resultado, estado) => new
                {
                    resultado.consola,
                    resultado.tipo,
                    estado
                }
            )
            .OrderBy(resultado => resultado.consola.NumeroConsola)
            .Select(resultado => new ConsolasDto(
                resultado.consola.ClaveConsola,
                resultado.consola.NumeroConsola,
                resultado.tipo.Nombre,
                resultado.estado.Nombre,
                _context.SesionesJuego.Any(s =>
                    s.ClaveConsola == resultado.consola.ClaveConsola &&
                    !s.Eliminado &&
                    s.ClaveDesvelada != null &&
                    (s.EstadoSesion == "Activa" || s.EstadoSesion == "Pausada"))
            ))
            .ToListAsync(cancellationToken);
    }

    public async Task<ConsolasDto?> ObtenerPorIdAsync(
        int claveConsola,
        CancellationToken cancellationToken = default)
    {
        return await _context.Consolas
            .AsNoTracking()
            .Where(consola =>
                consola.ClaveConsola == claveConsola &&
                !consola.Eliminado)
            .Join(
                _context.TiposConsola,
                consola => consola.ClaveTipoConsola,
                tipo => tipo.ClaveTipoConsola,
                (consola, tipo) => new { consola, tipo }
            )
            .Join(
                _context.EstadosConsola,
                resultado => resultado.consola.ClaveEstadoConsola,
                estado => estado.ClaveEstadoConsola,
                (resultado, estado) => new
                {
                    resultado.consola,
                    resultado.tipo,
                    estado
                }
            )
            .Select(resultado => new ConsolasDto(
                resultado.consola.ClaveConsola,
                resultado.consola.NumeroConsola,
                resultado.tipo.Nombre,
                resultado.estado.Nombre,
                _context.SesionesJuego.Any(s =>
                    s.ClaveConsola == resultado.consola.ClaveConsola &&
                    !s.Eliminado &&
                    s.ClaveDesvelada != null &&
                    (s.EstadoSesion == "Activa" || s.EstadoSesion == "Pausada"))
            ))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<ConsolasResumenDto> ObtenerResumenAsync(
        CancellationToken cancellationToken = default)
    {
        var conteos = await _context.Consolas
            .AsNoTracking()
            .Where(consola => !consola.Eliminado)
            .Join(
                _context.EstadosConsola,
                consola => consola.ClaveEstadoConsola,
                estado => estado.ClaveEstadoConsola,
                (consola, estado) => new
                {
                    Estado = estado.Nombre
                }
            )
            .GroupBy(resultado => resultado.Estado)
            .Select(grupo => new
            {
                Estado = grupo.Key,
                Cantidad = grupo.Count()
            })
            .ToListAsync(cancellationToken);

        var resumen = conteos.ToDictionary(
            x => x.Estado,
            x => x.Cantidad
        );

        return new ConsolasResumenDto(
            TotalConsolas: conteos.Sum(x => x.Cantidad),
            Disponibles: resumen.GetValueOrDefault("Disponible"),
            Ocupadas: resumen.GetValueOrDefault("Ocupada"),
            Apartadas: resumen.GetValueOrDefault("Apartada"),
            Pausadas: resumen.GetValueOrDefault("Pausada")
        );
    }

    public async Task<ConsolasDto> AsignarTipoAsync(
        int claveConsola,
        int claveTipoConsola,
        CancellationToken cancellationToken = default)
    {
        var consola = await _context.Consolas
            .FirstOrDefaultAsync(c => c.ClaveConsola == claveConsola && !c.Eliminado, cancellationToken)
            ?? throw new KeyNotFoundException("Consola no encontrada.");

        var tipoExiste = await _context.TiposConsola
            .AnyAsync(t => t.ClaveTipoConsola == claveTipoConsola && !t.Eliminado, cancellationToken);
        if (!tipoExiste)
            throw new KeyNotFoundException("Tipo de consola no encontrado.");

        if (consola.ClaveTipoConsola != claveTipoConsola)
        {
            var estado = await _context.EstadosConsola
                .Where(e => e.ClaveEstadoConsola == consola.ClaveEstadoConsola)
                .Select(e => e.Nombre)
                .FirstOrDefaultAsync(cancellationToken);
            if (estado != "Disponible")
                throw new InvalidOperationException("Solo se puede cambiar el tipo de una consola disponible.");

            consola.ClaveTipoConsola = claveTipoConsola;
            await _context.SaveChangesAsync(cancellationToken);
        }

        return (await ObtenerPorIdAsync(claveConsola, cancellationToken))!;
    }
}
