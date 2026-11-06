
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Configuracion.Dtos;
using RafitasGames.Application.Features.Configuracion.Exceptions;
using RafitasGames.Application.Features.Configuracion.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Configuracion;

public sealed class TipoArticuloAdminService : ITipoArticuloAdminService
{
    private readonly RafitasGamesDbContext _context;

    public TipoArticuloAdminService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<TipoArticuloConfigDto> CrearAsync(
        GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        var nombre = ValidarNombre(solicitud);

        var existe = await _context.TiposArticulo
            .AnyAsync(t =>
                !t.Eliminado &&
                t.Nombre.ToLower() == nombre.ToLower(),
                cancellationToken);

        if (existe)
            throw new ConfiguracionConflictoException(
                "Ya existe un artículo con ese nombre.");

        var articulo = new TipoArticulo
        {
            Nombre = nombre,
            FechaRegistro = DateTime.UtcNow,
            Eliminado = false
        };

        _context.TiposArticulo.Add(articulo);

        await _context.SaveChangesAsync(cancellationToken);

        return Mapear(articulo);
    }

    public async Task<TipoArticuloConfigDto> ReemplazarAsync(
        int claveTipoArticulo,
        GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        if (claveTipoArticulo <= 0)
            throw new ArgumentException("Artículo inválido.");

        var nombre = ValidarNombre(solicitud);

        var articulo = await _context.TiposArticulo
            .FirstOrDefaultAsync(
                t => t.ClaveTipoArticulo == claveTipoArticulo &&
                     !t.Eliminado,
                cancellationToken);

        if (articulo is null)
            throw new KeyNotFoundException("Artículo no encontrado.");

        var existe = await _context.TiposArticulo
            .AnyAsync(t =>
                t.ClaveTipoArticulo != claveTipoArticulo &&
                !t.Eliminado &&
                t.Nombre.ToLower() == nombre.ToLower(),
                cancellationToken);

        if (existe)
            throw new ConfiguracionConflictoException(
                "Ya existe otro artículo con ese nombre.");

        articulo.Nombre = nombre;

        await _context.SaveChangesAsync(cancellationToken);

        return Mapear(articulo);
    }

    public async Task<TipoArticuloConfigDto> TerminarAsync(
        int claveTipoArticulo,
        CancellationToken cancellationToken = default)
    {
        if (claveTipoArticulo <= 0)
            throw new ArgumentException("Artículo inválido.");

        var articulo = await _context.TiposArticulo
            .FirstOrDefaultAsync(
                t => t.ClaveTipoArticulo == claveTipoArticulo &&
                     !t.Eliminado,
                cancellationToken);

        if (articulo is null)
            throw new KeyNotFoundException("Artículo no encontrado.");

        articulo.Eliminado = true;

        await _context.SaveChangesAsync(cancellationToken);

        return Mapear(articulo);
    }

    private static string ValidarNombre(
        GuardarTipoArticuloSolicitudDto solicitud)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        var nombre = solicitud.Nombre?.Trim();

        if (string.IsNullOrWhiteSpace(nombre))
            throw new ArgumentException(
                "Escribe el nombre del artículo.");

        if (nombre.Length > 100)
            throw new ArgumentException(
                "El nombre no puede superar los 100 caracteres.");

        return nombre;
    }

    private static TipoArticuloConfigDto Mapear(TipoArticulo articulo)
    {
        return new TipoArticuloConfigDto(
            articulo.ClaveTipoArticulo,
            articulo.Nombre);
    }
}
