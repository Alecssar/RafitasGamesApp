using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Dtos;
using RafitasGames.Application.Features.Jornadas.Exceptions;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Caja;

public sealed class CorteService : ICorteService
{
    private const string EstadoPrecorte = "Precorte";
    private const string EstadoCerrada = "Cerrada";

    private readonly RafitasGamesDbContext _context;

    public CorteService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    // ---------- Precorte ----------

    public async Task<CorteDetalleDto> GenerarPrecorteAsync(
        GenerarPrecorteSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await GenerarPrecorteConTransaccionAsync(
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (EsConflictoConcurrencia(ex))
        {
            throw new JornadaConflictoException(
                "Otra operación modificó la caja al mismo tiempo. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg && EsConflictoConcurrencia(pg))
        {
            throw new JornadaConflictoException(
                "Conflicto al generar el precorte. Intenta nuevamente.");
        }
    }

    private async Task<CorteDetalleDto> GenerarPrecorteConTransaccionAsync(
        GenerarPrecorteSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        // 1. Validar los datos que envía la app.
        if (solicitud.EfectivoContado < 0)
        {
            throw new ArgumentException(
                "El efectivo contado no puede ser negativo.");
        }

        var conteo = solicitud.ConteoFinal ?? Array.Empty<ConteoArticuloDto>();

        if (conteo.Count == 0)
        {
            throw new ArgumentException(
                "El conteo final de equipo es obligatorio.");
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

        // 2. Debe existir una jornada abierta.
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta.");

        // 2.1 No hacer precorte con consolas rentadas todavía corriendo.
        //     Las desveladas no cuentan: siguen hasta la mañana.
        var consolasEnUso = await _context.SesionesJuego
            .AsNoTracking()
            .Where(s => s.ClaveJornada == jornada.ClaveJornada &&
                        !s.Eliminado &&
                        s.ClaveDesvelada == null &&
                        s.FechaHoraFin == null)
            .Join(_context.Consolas, s => s.ClaveConsola, c => c.ClaveConsola, (s, c) => c.NumeroConsola)
            .OrderBy(n => n)
            .ToListAsync(cancellationToken);
        if (consolasEnUso.Count > 0)
        {
            throw new JornadaConflictoException(
                "Primero finaliza las sesiones en curso (consola " +
                string.Join(", ", consolasEnUso.Select(n => n.ToString("00"))) + ").");
        }

        // 3. El conteo final debe tener los mismos artículos que el inicial.
        var conteoInicial = await CajaCalculos.ObtenerConteoAsync(
            _context,
            jornada.ClaveJornada,
            CajaCalculos.TipoConteoInicial,
            cancellationToken);

        var clavesSistema = conteoInicial
            .Select(c => c.ClaveTipoArticulo)
            .ToHashSet();

        var desconocido = conteo
            .FirstOrDefault(c => !clavesSistema.Contains(c.ClaveTipoArticulo));

        if (desconocido is not null)
        {
            throw new ArgumentException(
                $"El artículo {desconocido.ClaveTipoArticulo} no forma parte del conteo inicial.");
        }

        if (clavesSistema.Count != conteo.Count)
        {
            throw new ArgumentException(
                "Falta capturar el conteo final de algunos artículos.");
        }

        // 4. Si ya había un precorte sin cerrar, se ACTUALIZA ese mismo registro:
        //    la base solo permite un corte por jornada (índice único en ClaveJornada).
        var precorteAnterior = await _context.Cortes
            .Where(c =>
                c.ClaveJornada == jornada.ClaveJornada &&
                c.FechaHoraConfirmacion == null)
            .OrderByDescending(c => c.ClaveCorte)
            .FirstOrDefaultAsync(cancellationToken);

        var conteosFinalesAnteriores = await _context.ConteosEquipo
            .Where(c =>
                c.ClaveJornada == jornada.ClaveJornada &&
                c.TipoConteo == CajaCalculos.TipoConteoFinal &&
                !c.Eliminado)
            .ToListAsync(cancellationToken);

        foreach (var anterior in conteosFinalesAnteriores)
        {
            anterior.Eliminado = true;
        }

        // 5. Guardar el precorte con el efectivo esperado de este momento.
        var totales = await CajaCalculos
            .CalcularTotalesAsync(_context, jornada, cancellationToken);

        var ahora = DateTime.UtcNow;

        var corte = precorteAnterior ?? new Corte { ClaveJornada = jornada.ClaveJornada };
        corte.EfectivoEsperado = totales.EfectivoEsperado;
        corte.EfectivoContado = solicitud.EfectivoContado;
        corte.EfectivoFinalCaja = null;
        corte.FechaHoraPrecorte = ahora;
        corte.FechaHoraConfirmacion = null;
        corte.Eliminado = false;

        if (precorteAnterior is null)
            _context.Cortes.Add(corte);

        foreach (var fila in conteo)
        {
            _context.ConteosEquipo.Add(new ConteoEquipo
            {
                ClaveJornada = jornada.ClaveJornada,
                ClaveTipoArticulo = fila.ClaveTipoArticulo,
                Cantidad = fila.Cantidad,
                TipoConteo = CajaCalculos.TipoConteoFinal,
                FechaRegistro = ahora,
                Eliminado = false
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return await ConstruirDetalleAsync(corte, jornada, cancellationToken);
    }

    // Precorte pendiente de la jornada abierta (pantalla de revisión).
    public async Task<CorteDetalleDto> ObtenerPrecortePendienteAsync(
        CancellationToken cancellationToken = default)
    {
        var jornada = await CajaCalculos
            .ObtenerJornadaAbiertaAsync(_context, cancellationToken)
            ?? throw new JornadaConflictoException(
                "No hay una jornada abierta.");

        var corte = await _context.Cortes
            .AsNoTracking()
            .Where(c =>
                c.ClaveJornada == jornada.ClaveJornada &&
                !c.Eliminado &&
                c.FechaHoraConfirmacion == null)
            .OrderByDescending(c => c.FechaHoraPrecorte)
            .FirstOrDefaultAsync(cancellationToken)
            ?? throw new KeyNotFoundException(
                "No hay un precorte pendiente. Genera el precorte primero.");

        return await ConstruirDetalleAsync(corte, jornada, cancellationToken);
    }

    // ---------- Cierre oficial ----------

    public async Task<CorteDetalleDto> ConfirmarCierreAsync(
        int claveCorte,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await ConfirmarCierreConTransaccionAsync(
                claveCorte,
                cancellationToken);
        }
        catch (PostgresException ex) when (EsConflictoConcurrencia(ex))
        {
            throw new JornadaConflictoException(
                "Otra operación modificó la caja al mismo tiempo. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg && EsConflictoConcurrencia(pg))
        {
            throw new JornadaConflictoException(
                "Conflicto al confirmar el cierre. Intenta nuevamente.");
        }
    }

    private async Task<CorteDetalleDto> ConfirmarCierreConTransaccionAsync(
        int claveCorte,
        CancellationToken cancellationToken)
    {
        if (claveCorte <= 0)
        {
            throw new ArgumentException("Clave de corte inválida.");
        }

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 1. Consultar el precorte.
        var corte = await _context.Cortes
            .FirstOrDefaultAsync(
                c => c.ClaveCorte == claveCorte && !c.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Corte no encontrado.");

        if (corte.FechaHoraConfirmacion is not null)
        {
            throw new JornadaConflictoException(
                "Este corte ya fue cerrado.");
        }

        var jornada = await _context.Jornadas
            .FirstOrDefaultAsync(
                j => j.ClaveJornada == corte.ClaveJornada && !j.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Jornada no encontrada.");

        if (jornada.FechaHoraCierre is not null)
        {
            throw new JornadaConflictoException(
                "La jornada ya está cerrada.");
        }

        // 2. No cerrar con sesiones de juego en curso.
        var haySesionesAbiertas = await _context.SesionesJuego
            .AnyAsync(
                s => s.ClaveJornada == jornada.ClaveJornada &&
                     !s.Eliminado &&
                     s.ClaveDesvelada == null &&   // las desveladas siguen hasta la mañana
                     s.FechaHoraFin == null,
                cancellationToken);

        if (haySesionesAbiertas)
        {
            throw new JornadaConflictoException(
                "Hay sesiones de juego sin finalizar en esta jornada.");
        }

        // 3. Si hubo cobros o retiros después del precorte, hay que rehacerlo.
        var totales = await CajaCalculos
            .CalcularTotalesAsync(_context, jornada, cancellationToken);

        if (totales.EfectivoEsperado != corte.EfectivoEsperado)
        {
            throw new JornadaConflictoException(
                "Hubo movimientos de efectivo después del precorte. Genera el precorte de nuevo.");
        }

        // 4. Cerrar el corte y la jornada (fecha y hora automáticas).
        var ahora = DateTime.UtcNow;

        corte.FechaHoraConfirmacion = ahora;
        corte.EfectivoFinalCaja = corte.EfectivoContado;
        jornada.FechaHoraCierre = ahora;

        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);

        return await ConstruirDetalleAsync(corte, jornada, cancellationToken);
    }

    // ---------- Historial y detalle ----------

    public async Task<IReadOnlyList<CorteResumenDto>> ObtenerHistorialAsync(
        CancellationToken cancellationToken = default)
    {
        var cortes = await _context.Cortes
            .AsNoTracking()
            .Where(c => !c.Eliminado && c.FechaHoraConfirmacion != null)
            .Join(
                _context.Jornadas,
                corte => corte.ClaveJornada,
                jornada => jornada.ClaveJornada,
                (corte, jornada) => new { corte, jornada })
            .OrderByDescending(x => x.corte.FechaHoraConfirmacion)
            .ToListAsync(cancellationToken);

        return cortes
            .Select(x => new CorteResumenDto(
                x.corte.ClaveCorte,
                CrearFolio(x.corte.ClaveCorte),
                x.jornada.ClaveJornada,
                x.jornada.FechaHoraApertura,
                x.jornada.FechaHoraCierre,
                x.corte.EfectivoContado - x.corte.EfectivoEsperado,
                EstadoCerrada))
            .ToList();
    }

    public async Task<CorteDetalleDto?> ObtenerPorIdAsync(
        int claveCorte,
        CancellationToken cancellationToken = default)
    {
        var corte = await _context.Cortes
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.ClaveCorte == claveCorte && !c.Eliminado,
                cancellationToken);

        if (corte is null)
        {
            return null;
        }

        var jornada = await _context.Jornadas
            .AsNoTracking()
            .FirstOrDefaultAsync(
                j => j.ClaveJornada == corte.ClaveJornada,
                cancellationToken);

        if (jornada is null)
        {
            return null;
        }

        return await ConstruirDetalleAsync(corte, jornada, cancellationToken);
    }

    // ---------- Auxiliares ----------

    private async Task<CorteDetalleDto> ConstruirDetalleAsync(
        Corte corte,
        Jornada jornada,
        CancellationToken cancellationToken)
    {
        var totales = await CajaCalculos
            .CalcularTotalesAsync(_context, jornada, cancellationToken);

        var inicial = await CajaCalculos.ObtenerConteoAsync(
            _context,
            jornada.ClaveJornada,
            CajaCalculos.TipoConteoInicial,
            cancellationToken);

        var final = await CajaCalculos.ObtenerConteoAsync(
            _context,
            jornada.ClaveJornada,
            CajaCalculos.TipoConteoFinal,
            cancellationToken);

        var fisicos = final.ToDictionary(c => c.ClaveTipoArticulo, c => c.Cantidad);

        var comparado = inicial
            .Select(c =>
            {
                var fisica = fisicos.TryGetValue(c.ClaveTipoArticulo, out var valor)
                    ? valor
                    : 0;

                return new ConteoComparadoDto(
                    c.ClaveTipoArticulo,
                    c.Nombre,
                    c.Cantidad,
                    fisica,
                    fisica - c.Cantidad);
            })
            .ToList();

        return new CorteDetalleDto(
            corte.ClaveCorte,
            CrearFolio(corte.ClaveCorte),
            jornada.ClaveJornada,
            jornada.FechaHoraApertura,
            jornada.FechaHoraCierre,
            totales.FondoInicial,
            totales.CobrosEfectivo,
            totales.Transferencias,
            totales.TotalRetirado,
            corte.EfectivoEsperado,
            corte.EfectivoContado,
            corte.EfectivoContado - corte.EfectivoEsperado,
            corte.EfectivoFinalCaja,
            corte.FechaHoraPrecorte,
            corte.FechaHoraConfirmacion,
            corte.FechaHoraConfirmacion is null ? EstadoPrecorte : EstadoCerrada,
            comparado);
    }

    private static string CrearFolio(int claveCorte) => $"COR-{claveCorte:D3}";

    private static bool EsConflictoConcurrencia(PostgresException ex) =>
        ex.SqlState == PostgresErrorCodes.SerializationFailure ||
        ex.SqlState == PostgresErrorCodes.DeadlockDetected;
}
