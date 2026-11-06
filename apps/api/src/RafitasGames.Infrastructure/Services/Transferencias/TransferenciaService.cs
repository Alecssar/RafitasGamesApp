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
    private const string EstadoRechazada = "Rechazada";
    private readonly RafitasGamesDbContext _context;
    public TransferenciaService(RafitasGamesDbContext context)
    {
        _context = context;
    }
    public async Task<IReadOnlyList<TransferenciaDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default)
    {
        // Solo las transferencias de la jornada abierta (el día actual).
        // Sin jornada abierta no se muestra ninguna.
        var jornadaAbierta = await _context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .OrderByDescending(j => j.FechaHoraApertura)
            .Select(j => (int?)j.ClaveJornada)
            .FirstOrDefaultAsync(cancellationToken);
        if (jornadaAbierta is null)
            return Array.Empty<TransferenciaDto>();

        var pagos = await _context.Pagos
            .AsNoTracking()
            .Where(p => !p.Eliminado && p.MetodoPago == MetodoTransferencia &&
                        p.ClaveJornada == jornadaAbierta.Value)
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
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 1. Bloquear el pago.
        var pago = await _context.Pagos
            .FromSqlInterpolated($"""
            SELECT * FROM "Pago"
            WHERE "ClavePago" = {clavePago}
              AND NOT "Eliminado"
              AND "MetodoPago" = {MetodoTransferencia}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new KeyNotFoundException(
                "Transferencia no encontrada.");
        // 2. Solo se pueden verificar pagos pendientes.
        if (pago.EstadoVerificacionTransferencia != EstadoPendiente)
        {
            throw new InvalidOperationException(
                "La transferencia no está pendiente de verificación.");
        }





        // 3. Si pertenece a una sesión, procesar según su estado.
        if (pago.ClaveSesionJuego is not null)
        {
            var sesion = await _context.SesionesJuego
                .FromSqlInterpolated($"""
            SELECT * FROM "SesionJuego"
            WHERE "ClaveSesionJuego" = {pago.ClaveSesionJuego.Value}
              AND NOT "Eliminado"
            FOR UPDATE
            """)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new KeyNotFoundException(
                    "La sesión asociada no existe.");

            // Bloquear la consola asociada.
            var consola = await _context.Consolas
                .FromSqlInterpolated($"""
            SELECT * FROM "Consola"
            WHERE "ClaveConsola" = {sesion.ClaveConsola}
              AND NOT "Eliminado"
            FOR UPDATE
            """)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new KeyNotFoundException(
                    "La consola asociada no existe.");

            var estadoConsola = await _context.EstadosConsola
                .AsNoTracking()
                .Where(e =>
                    e.ClaveEstadoConsola == consola.ClaveEstadoConsola &&
                    !e.Eliminado)
                .Select(e => e.Nombre)
                .SingleOrDefaultAsync(cancellationToken);

            // CASO 1: Verificación de anticipo.
            if (sesion.EstadoSesion == "PendientePago")
            {
                if (sesion.FechaHoraInicio is not null ||
                    sesion.FechaHoraFin is not null)
                {
                    throw new InvalidOperationException(
                        "La sesión ya fue procesada.");
                }

                if (estadoConsola != "Disponible")
                {
                    throw new InvalidOperationException(
                        "La consola ya no está disponible.");
                }

                var existeOtraSesion = await _context.SesionesJuego
                    .AnyAsync(
                        s => s.ClaveConsola == consola.ClaveConsola &&
                             s.ClaveSesionJuego != sesion.ClaveSesionJuego &&
                             !s.Eliminado &&
                             s.FechaHoraFin == null,
                        cancellationToken);

                if (existeOtraSesion)
                {
                    throw new InvalidOperationException(
                        "La consola tiene otra sesión sin finalizar.");
                }

                var claveEstadoOcupada = await _context.EstadosConsola
                    .AsNoTracking()
                    .Where(e => !e.Eliminado && e.Nombre == "Ocupada")
                    .Select(e => (int?)e.ClaveEstadoConsola)
                    .SingleOrDefaultAsync(cancellationToken);

                if (claveEstadoOcupada is null)
                {
                    throw new InvalidOperationException(
                        "No existe un estado de consola Ocupada válido.");
                }

                sesion.EstadoSesion = "Activa";
                sesion.FechaHoraInicio = DateTime.UtcNow;

                consola.ClaveEstadoConsola = claveEstadoOcupada.Value;
            }
            // CASO 2: Verificación del pago de cierre.
            else if (sesion.EstadoSesion == "PendientePagoCierre")
            {
                if (sesion.FechaHoraInicio is null ||
                    sesion.FechaHoraFin is null)
                {
                    throw new InvalidOperationException(
                        "La sesión no tiene un cierre válido.");
                }

                if (estadoConsola is not ("Ocupada" or "Pausada"))
                {
                    throw new InvalidOperationException(
                        "El estado de la consola no permite completar el cierre.");
                }

                var existeOtraSesion = await _context.SesionesJuego
                    .AnyAsync(
                        s => s.ClaveConsola == consola.ClaveConsola &&
                             s.ClaveSesionJuego != sesion.ClaveSesionJuego &&
                             !s.Eliminado &&
                             s.FechaHoraFin == null,
                        cancellationToken);

                if (existeOtraSesion)
                {
                    throw new InvalidOperationException(
                        "La consola tiene otra sesión sin finalizar.");
                }

                var claveEstadoDisponible = await _context.EstadosConsola
                    .AsNoTracking()
                    .Where(e => !e.Eliminado && e.Nombre == "Disponible")
                    .Select(e => (int?)e.ClaveEstadoConsola)
                    .SingleOrDefaultAsync(cancellationToken);

                if (claveEstadoDisponible is null)
                {
                    throw new InvalidOperationException(
                        "No existe un estado de consola Disponible válido.");
                }

                sesion.EstadoSesion = "Finalizada";
                consola.ClaveEstadoConsola = claveEstadoDisponible.Value;
            }
            // CASO 3: pago de controles extra con la sesión en curso (o ya cerrada):
            // solo se verifica el pago, la sesión no cambia.
            else if (sesion.EstadoSesion is not ("Activa" or "Pausada" or "Finalizada"))
            {
                throw new InvalidOperationException(
                    "La sesión no está pendiente de una transferencia válida.");
            }
        }





        // 8. Marcar el pago como verificado.
        pago.EstadoVerificacionTransferencia = EstadoVerificada;
        await _context.SaveChangesAsync(cancellationToken);
        // 9. Confirmar todas las operaciones.
        await transaccion.CommitAsync(cancellationToken);
        var lista = await ObtenerTodasAsync(cancellationToken);
        return lista.First(t => t.ClavePago == clavePago);
    }

    public async Task<TransferenciaDto> RechazarAsync(
        int clavePago,
        CancellationToken cancellationToken = default)
    {
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 1. Bloquear el pago.
        var pago = await _context.Pagos
            .FromSqlInterpolated($"""
            SELECT * FROM "Pago"
            WHERE "ClavePago" = {clavePago}
              AND NOT "Eliminado"
              AND "MetodoPago" = {MetodoTransferencia}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken)
            ?? throw new KeyNotFoundException(
                "Transferencia no encontrada.");

        // 2. Solo rechazar pagos pendientes.
        if (pago.EstadoVerificacionTransferencia != EstadoPendiente)
        {
            throw new InvalidOperationException(
                "La transferencia no está pendiente de verificación.");
        }
        // 3. Si pertenece a una sesión, validar el tipo de pendiente.
        if (pago.ClaveSesionJuego is not null)
        {
            var sesion = await _context.SesionesJuego
                .FromSqlInterpolated($"""
        SELECT * FROM "SesionJuego"
        WHERE "ClaveSesionJuego" = {pago.ClaveSesionJuego.Value}
          AND NOT "Eliminado"
        FOR UPDATE
        """)
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new KeyNotFoundException(
                    "La sesión asociada no existe.");

            bool esAnticipoPendiente =
                sesion.EstadoSesion == "PendientePago" &&
                sesion.FechaHoraInicio is null &&
                sesion.FechaHoraFin is null;

            bool esCierrePendiente =
                sesion.EstadoSesion == "PendientePagoCierre" &&
                sesion.FechaHoraInicio is not null &&
                sesion.FechaHoraFin is not null;

            if (!esAnticipoPendiente && !esCierrePendiente)
            {
                throw new InvalidOperationException(
                    "La sesión ya no está pendiente de una transferencia válida.");
            }
        }
        // 4. Conservar el pago y marcarlo como rechazado.
        pago.EstadoVerificacionTransferencia = EstadoRechazada;

        await _context.SaveChangesAsync(cancellationToken);

        await transaccion.CommitAsync(cancellationToken);

        // 5. Devolver el registro actualizado.
        var lista = await ObtenerTodasAsync(cancellationToken);

        return lista.First(t => t.ClavePago == clavePago);
    }

}
