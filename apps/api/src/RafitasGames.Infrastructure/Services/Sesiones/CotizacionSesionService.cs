
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Application.Features.Sesiones.Exceptions;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class CotizacionSesionService : ICotizacionSesionService
{
    private readonly RafitasGamesDbContext _context;

    public CotizacionSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<CotizarSesionRespuestaDto> CotizarAsync(
        CotizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        if (solicitud.ClaveConsola <= 0)
            throw new ArgumentException("Consola inválida.");

        if (solicitud.CantidadControles is < 1 or > 5)
            throw new ArgumentException("Se permiten de 1 a 5 controles.");

        if (solicitud.Modalidad is not ("Fijo" or "Promoción" or "Abierto"))
            throw new ArgumentException("Modalidad inválida.");

        if (solicitud.Modalidad == "Fijo" &&
            (solicitud.DuracionMinutos is null ||
             solicitud.DuracionMinutos % 60 != 0 ||
             solicitud.DuracionMinutos < 60 ||
             solicitud.DuracionMinutos > 300 ||
             solicitud.ClavePromocion is not null))
            throw new ArgumentException("Configuración fija inválida.");

        if (solicitud.Modalidad == "Promoción" &&
            (solicitud.ClavePromocion is null or <= 0 ||
             solicitud.DuracionMinutos is not null))
            throw new ArgumentException("Configuración de promoción inválida.");

        if (solicitud.Modalidad == "Abierto" &&
            (solicitud.DuracionMinutos is not null ||
             solicitud.ClavePromocion is not null))
            throw new ArgumentException("Configuración abierta inválida.");

        var ahora = DateTime.UtcNow;

        var consola = await _context.Consolas
            .AsNoTracking()
            .Where(c => c.ClaveConsola == solicitud.ClaveConsola &&
                        !c.Eliminado)
            .Join(
                _context.EstadosConsola.Where(e => !e.Eliminado),
                c => c.ClaveEstadoConsola,
                e => e.ClaveEstadoConsola,
                (c, e) => new
                {
                    c.ClaveTipoConsola,
                    Estado = e.Nombre
                })
            .SingleOrDefaultAsync(cancellationToken);

        if (consola is null)
            throw new KeyNotFoundException("Consola no encontrada.");

        if (consola.Estado != "Disponible")
            throw new CotizacionConflictoException("La consola no está disponible.");

        int incluidos = Math.Min(solicitud.CantidadControles, 2);
        int extras = Math.Max(0, solicitud.CantidadControles - 2);
        decimal precioExtras = 0m;

        if (extras > 0)
        {
            var precioControl = await _context.PreciosControlExtra
                .AsNoTracking()
                .Where(p => !p.Eliminado &&
                            p.VigenciaDesde <= ahora &&
                            (p.VigenciaHasta == null ||
                             p.VigenciaHasta >= ahora))
                .OrderByDescending(p => p.VigenciaDesde)
                .Select(p => (decimal?)p.PrecioPorControl)
                .FirstOrDefaultAsync(cancellationToken);

            if (precioControl is null)
                throw new CotizacionConflictoException(
                    "No existe un precio vigente para controles extra.");

            precioExtras = extras * precioControl.Value;
        }

        int? claveTarifa = null;
        int? clavePromocion = null;
        int? duracion = solicitud.DuracionMinutos;
        decimal? precioHora = null;
        decimal? precioBase = null;

        if (solicitud.Modalidad == "Promoción")
        {
            var promocion = await _context.Promociones
                .AsNoTracking()
                .Where(p => p.ClavePromocion == solicitud.ClavePromocion &&
                            p.ClaveTipoConsola == consola.ClaveTipoConsola &&
                            !p.Eliminado &&
                            p.VigenciaDesde <= ahora &&
                            (p.VigenciaHasta == null ||
                             p.VigenciaHasta >= ahora))
                .Select(p => new
                {
                    p.ClavePromocion,
                    p.DuracionHoras,
                    p.Precio
                })
                .SingleOrDefaultAsync(cancellationToken);

            if (promocion is null)
                throw new CotizacionConflictoException(
                    "Promoción no vigente o incompatible.");

            clavePromocion = promocion.ClavePromocion;
            duracion = checked(promocion.DuracionHoras * 60);
            precioBase = promocion.Precio;
        }
        else
        {
            var tarifa = await _context.Tarifas
                .AsNoTracking()
                .Where(t => !t.Eliminado &&
                            t.ClaveTipoConsola == consola.ClaveTipoConsola &&
                            t.VigenciaDesde <= ahora &&
                            (t.VigenciaHasta == null ||
                             t.VigenciaHasta >= ahora))
                .Join(
                    _context.TiposServicio.Where(t =>
                        !t.Eliminado && t.Nombre == "Juego por hora"),
                    tarifa => tarifa.ClaveTipoServicio,
                    tipo => tipo.ClaveTipoServicio,
                    (tarifa, tipo) => new
                    {
                        tarifa.ClaveTarifa,
                        tarifa.Precio,
                        tarifa.VigenciaDesde
                    })
                .OrderByDescending(t => t.VigenciaDesde)
                .FirstOrDefaultAsync(cancellationToken);

            if (tarifa is null)
                throw new CotizacionConflictoException(
                    "No existe tarifa por hora vigente.");

            claveTarifa = tarifa.ClaveTarifa;
            precioHora = tarifa.Precio;

            if (solicitud.Modalidad == "Fijo")
                precioBase = tarifa.Precio * (duracion!.Value / 60m);
        }

        decimal? total = solicitud.Modalidad == "Abierto"
            ? null
            : precioBase!.Value + precioExtras;

        return new CotizarSesionRespuestaDto(
            solicitud.ClaveConsola,
            solicitud.Modalidad,
            duracion,
            claveTarifa,
            clavePromocion,
            solicitud.CantidadControles,
            incluidos,
            extras,
            precioHora,
            precioBase,
            precioExtras,
            total,
            solicitud.Modalidad != "Abierto",
            // Fijo / Promoción: el pago previo cubre el precio base y los controles extra.
            solicitud.Modalidad != "Abierto" ? total : null
        );
    }
}