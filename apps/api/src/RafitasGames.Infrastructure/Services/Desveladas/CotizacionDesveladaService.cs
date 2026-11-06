using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

public sealed class CotizacionDesveladaService : ICotizacionDesveladaService
{
    
    public const decimal PorcentajeAnticipo = 0.30m;
    private const int MinPersonasPorConsola = 1;
    private const int MaxPersonasPorConsola = 4;

    private readonly RafitasGamesDbContext _context;

    public CotizacionDesveladaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<CotizarDesveladaRespuestaDto> CotizarAsync(
        CotizarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        // Las fechas deben llegar con zona horaria ("...Z"); PostgreSQL las guarda en UTC.
        if (solicitud.FechaHoraProgramada.Kind == DateTimeKind.Unspecified)
            throw new ArgumentException(
                "La fecha y hora debe incluir zona horaria (por ejemplo, en UTC).");

        var fechaUtc = solicitud.FechaHoraProgramada.ToUniversalTime();
        var ahora = DateTime.UtcNow;

        if (fechaUtc <= ahora)
            throw new ArgumentException("La fecha y hora de la desvelada debe ser futura.");

        if (solicitud.Consolas is null || solicitud.Consolas.Count == 0)
            throw new ArgumentException("Selecciona al menos una consola.");

        if (solicitud.Consolas.Any(c => c.ClaveConsola <= 0))
            throw new ArgumentException("Consola inválida.");

        if (solicitud.Consolas.Select(c => c.ClaveConsola).Distinct().Count()
            != solicitud.Consolas.Count)
            throw new ArgumentException(
                "No se puede repetir una consola en la misma desvelada.");

        if (solicitud.Consolas.Any(c =>
                c.CantidadPersonas is < MinPersonasPorConsola or > MaxPersonasPorConsola))
            throw new ArgumentException(
                $"Cada consola admite de {MinPersonasPorConsola} a {MaxPersonasPorConsola} personas.");

        var claves = solicitud.Consolas.Select(c => c.ClaveConsola).ToList();

        var consolas = await _context.Consolas
            .AsNoTracking()
            .Where(c => claves.Contains(c.ClaveConsola) && !c.Eliminado)
            .Join(
                _context.EstadosConsola.Where(e => !e.Eliminado),
                c => c.ClaveEstadoConsola,
                e => e.ClaveEstadoConsola,
                (c, e) => new
                {
                    c.ClaveConsola,
                    c.NumeroConsola,
                    c.ClaveTipoConsola,
                    Estado = e.Nombre
                })
            .Join(
                _context.TiposConsola.Where(t => !t.Eliminado),
                x => x.ClaveTipoConsola,
                t => t.ClaveTipoConsola,
                (x, t) => new
                {
                    x.ClaveConsola,
                    x.NumeroConsola,
                    x.ClaveTipoConsola,
                    x.Estado,
                    TipoConsola = t.Nombre
                })
            .ToListAsync(cancellationToken);

        if (consolas.Count != claves.Count)
            throw new KeyNotFoundException("Una o más consolas no existen.");

        // El tipo (y por lo tanto la tarifa) lo elige el encargado en el formulario.
        var tiposElegidos = solicitud.Consolas
            .Where(c => c.ClaveTipoConsola.HasValue)
            .ToDictionary(c => c.ClaveConsola, c => c.ClaveTipoConsola!.Value);
        if (tiposElegidos.Count > 0)
        {
            var nombresTipo = await _context.TiposConsola
                .AsNoTracking()
                .Where(t => !t.Eliminado)
                .ToDictionaryAsync(t => t.ClaveTipoConsola, t => t.Nombre, cancellationToken);
            consolas = consolas
                .Select(c =>
                {
                    if (!tiposElegidos.TryGetValue(c.ClaveConsola, out var tipo))
                        return c;
                    if (!nombresTipo.TryGetValue(tipo, out var nombre))
                        throw new KeyNotFoundException("Tipo de consola no encontrado.");
                    return c with { ClaveTipoConsola = tipo, TipoConsola = nombre };
                })
                .ToList();
        }


        // La desvelada no compromete la consola: se registra aunque hoy esté Ocupada o Apartada.


                // Solo una desvelada Confirmada protege su consola (9 p. m. a 9 a. m.).
        var enConflicto = await ConflictoConsolasDesvelada.ObtenerConsolasEnConflictoAsync(
            _context, claves, fechaUtc, 0, cancellationToken);

        if (enConflicto.Count > 0)
        {
            var numeros = consolas
                .Where(c => enConflicto.Contains(c.ClaveConsola))
                .Select(c => c.NumeroConsola)
                .OrderBy(n => n);

            throw new DesveladaConflictoException(
                $"Consolas con otra desvelada confirmada en ese horario: {string.Join(", ", numeros)}.");
        }

        var tiposConsola = consolas.Select(c => c.ClaveTipoConsola).Distinct().ToList();

        var tarifas = await _context.Tarifas
            .AsNoTracking()
            .Where(t => !t.Eliminado &&
                        tiposConsola.Contains(t.ClaveTipoConsola) &&
                        t.VigenciaDesde <= ahora &&
                        (t.VigenciaHasta == null || t.VigenciaHasta >= ahora))
            .Join(
                _context.TiposServicio.Where(s => !s.Eliminado && s.Nombre == "Desvelada"),
                t => t.ClaveTipoServicio,
                s => s.ClaveTipoServicio,
                (t, s) => new
                {
                    t.ClaveTarifa,
                    t.ClaveTipoConsola,
                    t.Precio,
                    t.VigenciaDesde
                })
            .ToListAsync(cancellationToken);

        var tarifaPorTipo = new Dictionary<int, (int ClaveTarifa, decimal Precio)>();

        foreach (var tipo in tiposConsola)
        {
            var tarifa = tarifas
                .Where(t => t.ClaveTipoConsola == tipo)
                .OrderByDescending(t => t.VigenciaDesde)
                .FirstOrDefault();

            if (tarifa is null)
            {
                var nombre = consolas.First(c => c.ClaveTipoConsola == tipo).TipoConsola;
                throw new DesveladaConflictoException(
                    $"No existe tarifa de desvelada vigente para {nombre}.");
            }

            tarifaPorTipo[tipo] = (tarifa.ClaveTarifa, tarifa.Precio);
        }

        var lineas = solicitud.Consolas
            .Select(s =>
            {
                var consola = consolas.Single(c => c.ClaveConsola == s.ClaveConsola);
                var (claveTarifa, precio) = tarifaPorTipo[consola.ClaveTipoConsola];

                return new CotizarDesveladaConsolaDto(
                    consola.ClaveConsola,
                    consola.NumeroConsola,
                    consola.TipoConsola,
                    s.CantidadPersonas,
                    claveTarifa,
                    precio,
                    s.CantidadPersonas * precio);
            })
            .OrderBy(l => l.NumeroConsola)
            .ToList();

        var total = lineas.Sum(l => l.Subtotal);

        // Igual que minDeposit() de la app móvil: se redondea hacia arriba al peso.
        var anticipoMinimo = Math.Ceiling(total * PorcentajeAnticipo);

        return new CotizarDesveladaRespuestaDto(
            fechaUtc,
            lineas,
            lineas.Sum(l => l.CantidadPersonas),
            total,
            PorcentajeAnticipo,
            anticipoMinimo);
    }
}