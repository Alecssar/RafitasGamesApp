using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Application.Features.Estadisticas.Dtos;
using RafitasGames.Application.Features.Estadisticas.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Estadisticas;

public sealed class EstadisticasService : IEstadisticasService
{
    // PENDIENTE: confirmar con el grupo el nombre exacto del estado cancelado.
    private const string EstadoCancelada = "Cancelada";

    private readonly RafitasGamesDbContext _context;
    private readonly IConsolaConsultaService _consolas;

    public EstadisticasService(
        RafitasGamesDbContext context,
        IConsolaConsultaService consolas)
    {
        _context = context;
        _consolas = consolas;
    }

    public async Task<EstadisticasDto> ObtenerAsync(
        DateTime desde,
        DateTime hasta,
        CancellationToken cancellationToken = default)
    {
        if (desde.Kind == DateTimeKind.Unspecified || hasta.Kind == DateTimeKind.Unspecified)
            throw new ArgumentException(
                "Las fechas deben incluir zona horaria (por ejemplo, terminar en Z).");

        var desdeUtc = desde.ToUniversalTime();
        var hastaUtc = hasta.ToUniversalTime();

        if (hastaUtc <= desdeUtc)
            throw new ArgumentException("El rango de fechas es inválido.");

        if ((hastaUtc - desdeUtc).TotalDays > 366)
            throw new ArgumentException("El rango máximo es de un año.");

        // Las operaciones canceladas no cuentan como ingreso, pero siguen en el historial.
        var desveladasCanceladas = await _context.Desveladas
            .AsNoTracking()
            .Where(d => d.EstadoDesvelada == EstadoCancelada)
            .Select(d => d.ClaveDesvelada)
            .ToListAsync(cancellationToken);

        var sesionesCanceladas = await _context.SesionesJuego
            .AsNoTracking()
            .Where(s => s.EstadoSesion == EstadoCancelada)
            .Select(s => s.ClaveSesionJuego)
            .ToListAsync(cancellationToken);

        var pagosPeriodo = await _context.Pagos
            .AsNoTracking()
            .Where(p => !p.Eliminado &&
                        p.FechaHoraPago >= desdeUtc &&
                        p.FechaHoraPago < hastaUtc)
            .Select(p => new
            {
                p.MontoPagado,
                p.MetodoPago,
                p.ClaveSesionJuego,
                p.ClaveDesvelada
            })
            .ToListAsync(cancellationToken);

        var pagos = pagosPeriodo
            .Where(p =>
                (p.ClaveDesvelada == null || !desveladasCanceladas.Contains(p.ClaveDesvelada.Value)) &&
                (p.ClaveSesionJuego == null || !sesionesCanceladas.Contains(p.ClaveSesionJuego.Value)))
            .ToList();

        var sesionesNormales = await _context.SesionesJuego
            .AsNoTracking()
            .CountAsync(s => !s.Eliminado &&
                             s.EstadoSesion != EstadoCancelada &&
                             s.FechaHoraInicio != null &&
                             s.FechaHoraInicio >= desdeUtc &&
                             s.FechaHoraInicio < hastaUtc,
                cancellationToken);

        // Las desveladas se cuentan por su fecha programada; los ingresos, por fecha de pago.
        var desveladas = await _context.Desveladas
            .AsNoTracking()
            .CountAsync(d => !d.Eliminado &&
                             d.EstadoDesvelada != EstadoCancelada &&
                             d.FechaHoraProgramada >= desdeUtc &&
                             d.FechaHoraProgramada < hastaUtc,
                cancellationToken);

        var cortes = await _context.Cortes
            .AsNoTracking()
            .Where(c => !c.Eliminado &&
                        c.FechaHoraPrecorte >= desdeUtc &&
                        c.FechaHoraPrecorte < hastaUtc)
            .OrderByDescending(c => c.FechaHoraPrecorte)
            .Select(c => new CorteHistorialDto(
                c.ClaveCorte,
                c.FechaHoraPrecorte,
                c.EfectivoEsperado,
                c.EfectivoContado,
                c.EfectivoContado - c.EfectivoEsperado,
                c.FechaHoraConfirmacion != null))
            .ToListAsync(cancellationToken);

        var estadoConsolas = await _consolas.ObtenerResumenAsync(cancellationToken);

        var sinDatos = pagos.Count == 0 && sesionesNormales == 0 &&
                       desveladas == 0 && cortes.Count == 0;

        return new EstadisticasDto(
            desdeUtc,
            hastaUtc,
            pagos.Sum(p => p.MontoPagado),
            new IngresosPorOrigenDto(
                sesionesNormales,
                pagos.Where(p => p.ClaveSesionJuego != null).Sum(p => p.MontoPagado)),
            new IngresosPorOrigenDto(
                desveladas,
                pagos.Where(p => p.ClaveDesvelada != null).Sum(p => p.MontoPagado)),
            new FormasPagoDto(
                pagos.Where(p => p.MetodoPago == "Efectivo").Sum(p => p.MontoPagado),
                pagos.Where(p => p.MetodoPago == "Transferencia").Sum(p => p.MontoPagado)),
            cortes,
            estadoConsolas,
            sinDatos);
    }
}