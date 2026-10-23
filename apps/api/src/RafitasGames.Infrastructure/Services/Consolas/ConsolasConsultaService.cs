
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Consolas.Dtos;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Infrastructure.Persistence;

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
                resultado.estado.Nombre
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
                resultado.estado.Nombre
            ))
            .FirstOrDefaultAsync(cancellationToken);
    }

}
