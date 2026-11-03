using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Transferencias.Dtos;
using RafitasGames.Application.Features.Transferencias.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Transferencias;

// Las transferencias son los pagos con método "Transferencia"
// (de desveladas o de sesiones). Se registran como "Pendiente".
public sealed class TransferenciaService : ITransferenciaService
{
    private const string MetodoTransferencia = "Transferencia";
    private const string EstadoPendiente = "Pendiente";
    private const string EstadoVerificada = "Verificada";

    private readonly RafitasGamesDbContext _context;

    public TransferenciaService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<TransferenciaDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default)
    {
        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => !p.Eliminado && p.MetodoPago == MetodoTransferencia)
            .OrderByDescending(p => p.FechaHoraPago)
            .ToListAsync(cancellationToken);

        // Número de consola de las sesiones, para la descripción.
        var clavesSesion = pagos
            .Where(p => p.ClaveSesionJuego != null)
            .Select(p => p.ClaveSesionJuego!.Value)
            .Distinct()
            .ToList();

        var consolasPorSesion = await (
            from s in _context.SesionesJuego.AsNoTracking()
            join c in _context.Consolas on s.ClaveConsola equals c.ClaveConsola
            where clavesSesion.Contains(s.ClaveSesionJuego)
            select new { s.ClaveSesionJuego, c.NumeroConsola })
            .ToDictionaryAsync(x => x.ClaveSesionJuego, x => x.NumeroConsola, cancellationToken);

        return pagos
            .Select(p =>
            {
                string origen;
                string descripcion;

                if (p.ClaveDesvelada is not null)
                {
                    origen = "Desvelada";
                    descripcion = $"Pago de desvelada #{p.ClaveDesvelada}";
                }
                else if (p.ClaveSesionJuego is not null &&
                         consolasPorSesion.TryGetValue(p.ClaveSesionJuego.Value, out var numero))
                {
                    origen = "Sesión";
                    descripcion = $"Pago de sesión · Consola {numero:D2}";
                }
                else
                {
                    origen = "Sesión";
                    descripcion = "Pago registrado";
                }

                return new TransferenciaDto(
                    p.ClavePago,
                    $"TR-{p.ClavePago:D3}",
                    p.MontoPagado,
                    origen,
                    descripcion,
                    p.EstadoVerificacionTransferencia ?? EstadoPendiente,
                    p.FechaHoraPago);
            })
            .ToList();
    }

    public async Task<TransferenciaDto> VerificarAsync(
        int clavePago,
        CancellationToken cancellationToken = default)
    {
        var pago = await _context.Pagos
            .FirstOrDefaultAsync(
                p => p.ClavePago == clavePago &&
                     !p.Eliminado &&
                     p.MetodoPago == MetodoTransferencia,
                cancellationToken)
            ?? throw new KeyNotFoundException("Transferencia no encontrada.");

        if (pago.EstadoVerificacionTransferencia == EstadoVerificada)
        {
            throw new InvalidOperationException("Esta transferencia ya fue verificada.");
        }

        pago.EstadoVerificacionTransferencia = EstadoVerificada;
        await _context.SaveChangesAsync(cancellationToken);

        var lista = await ObtenerTodasAsync(cancellationToken);
        return lista.First(t => t.ClavePago == clavePago);
    }
}
