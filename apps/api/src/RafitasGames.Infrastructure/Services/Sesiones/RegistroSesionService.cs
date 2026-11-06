
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class RegistroSesionService : IRegistroSesionService
{
    private readonly RafitasGamesDbContext _context;
    private readonly ICotizacionSesionService _cotizacionService;

    public RegistroSesionService(
        RafitasGamesDbContext context,
        ICotizacionSesionService cotizacionService)
    {
        _context = context;
        _cotizacionService = cotizacionService;
    }
    public async Task<RegistrarSesionRespuestaDto> RegistrarAsync(
        RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarConTransaccionAsync(
                solicitud,
                cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new CotizacionConflictoException(
                "Otra operación modificó la consola. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia al registrar la sesión.");
        }
    }

    private async Task<RegistrarSesionRespuestaDto> RegistrarConTransaccionAsync(
        RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);
        if (solicitud.Modalidad != "Abierto" &&
            solicitud.MetodoPago is not ("Efectivo" or "Transferencia"))
        {
            throw new ArgumentException(
                "El método de pago debe ser Efectivo o Transferencia.");
        }

        if (solicitud.Modalidad == "Abierto" &&
            !string.IsNullOrWhiteSpace(solicitud.MetodoPago))
        {
            throw new ArgumentException(
                "La modalidad Abierto no requiere método de pago.");
        }
        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // 1. Consultar las jornadas abiertas.
        var jornadasAbiertas = await _context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .Select(j => j.ClaveJornada)
            .Take(2)
            .ToListAsync(cancellationToken);

        // 2. Exigir exactamente una jornada abierta.
        if (jornadasAbiertas.Count != 1)
        {
            throw new CotizacionConflictoException(
                jornadasAbiertas.Count == 0
                    ? "No existe una jornada abierta."
                    : "Existen varias jornadas abiertas.");
        }

        // 3. Bloquear y consultar la consola.
        var consola = await _context.Consolas
            .FromSqlInterpolated($"""
                SELECT * FROM "Consola"
                WHERE "ClaveConsola" = {solicitud.ClaveConsola}
                FOR UPDATE
                """)
            .SingleOrDefaultAsync(cancellationToken);

        if (consola is null || consola.Eliminado)
        {
            throw new KeyNotFoundException("Consola no encontrada.");
        }

        // 4. Validar la desvelada cuando la sesión proviene de una.
        if (solicitud.ClaveDesvelada.HasValue)
        {
            if (solicitud.ClaveDesvelada.Value <= 0)
            {
                throw new ArgumentException("Clave de desvelada inválida.");
            }

            var desvelada = await _context.Desveladas
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    d => d.ClaveDesvelada == solicitud.ClaveDesvelada.Value
                         && !d.Eliminado,
                    cancellationToken);

            if (desvelada is null)
            {
                throw new KeyNotFoundException(
                    "No se encontró la desvelada indicada.");
            }

            if (desvelada.EstadoDesvelada != "Confirmada")
            {
                throw new CotizacionConflictoException(
                    "No se puede iniciar la sesión porque la desvelada no está confirmada.");
            }

            // La desvelada empieza a su hora (21:00); antes no se puede iniciar.
            if (DateTime.UtcNow < desvelada.FechaHoraProgramada)
            {
                throw new CotizacionConflictoException(
                    "La desvelada se puede iniciar a partir de las 21:00.");
            }

            var consolaPerteneceADesvelada =
                await _context.DetallesDesvelada
                    .AsNoTracking()
                    .AnyAsync(
                        d => d.ClaveDesvelada == solicitud.ClaveDesvelada.Value
                             && d.ClaveConsola == consola.ClaveConsola
                             && !d.Eliminado,
                        cancellationToken);

            if (!consolaPerteneceADesvelada)
            {
                throw new CotizacionConflictoException(
                    "La consola seleccionada no pertenece a esta desvelada.");
            }

            // Cada consola de la desvelada se inicia una sola vez.
            var yaIniciada = await _context.SesionesJuego
                .AsNoTracking()
                .AnyAsync(
                    s => s.ClaveDesvelada == solicitud.ClaveDesvelada.Value
                         && s.ClaveConsola == consola.ClaveConsola
                         && !s.Eliminado,
                    cancellationToken);

            if (yaIniciada)
            {
                throw new CotizacionConflictoException(
                    "Esta consola ya inició su sesión de desvelada.");
            }
        }

        // 5. Comprobar que la consola esté disponible.
        var estado = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e =>
                e.ClaveEstadoConsola == consola.ClaveEstadoConsola &&
                !e.Eliminado)
            .Select(e => e.Nombre)
            .SingleOrDefaultAsync(cancellationToken);

        if (estado != "Disponible")
        {
            throw new CotizacionConflictoException(
                "La consola no está disponible.");
        }
        if (solicitud.ClaveSesionJuego.HasValue)
        {
            if (solicitud.MetodoPago != "Efectivo")
            {
                throw new ArgumentException(
                    "Una sesión pendiente solo puede continuarse mediante efectivo.");
            }

            return await ContinuarSesionConEfectivoAsync(
                solicitud,
                consola,
                jornadasAbiertas[0],
                transaccion,
                cancellationToken);
        }
        // 3. Recalcular la cotización con datos de PostgreSQL.
        var cotizacion = await _cotizacionService.CotizarAsync(
            new CotizarSesionSolicitudDto(
                solicitud.ClaveConsola,
                solicitud.Modalidad,
                solicitud.CantidadControles,
                solicitud.DuracionMinutos,
                solicitud.ClavePromocion
            ),
            cancellationToken
        );

        int? clavePrecioControlExtra = null;
        decimal? precioControlExtraUnitario = null;

        if (cotizacion.ControlesExtra > 0)
        {
            var ahora = DateTime.UtcNow;

            var precioControl = await _context.PreciosControlExtra
                .AsNoTracking()
                .Where(p =>
                    !p.Eliminado &&
                    p.VigenciaDesde <= ahora &&
                    (p.VigenciaHasta == null ||
                     p.VigenciaHasta >= ahora))
                .OrderByDescending(p => p.VigenciaDesde)
                .Select(p => new
                {
                    p.ClavePrecioControlExtra,
                    p.PrecioPorControl
                })
                .FirstOrDefaultAsync(cancellationToken);

            if (precioControl is null ||
                precioControl.PrecioPorControl * cotizacion.ControlesExtra
                    != cotizacion.PrecioControlesExtra)
            {
                throw new CotizacionConflictoException(
                    "El precio de controles extra cambió. Vuelve a cotizar.");
            }

            clavePrecioControlExtra = precioControl.ClavePrecioControlExtra;
            precioControlExtraUnitario = precioControl.PrecioPorControl;
        }
        var existeSesionSinFinalizar = await _context.SesionesJuego
            .AsNoTracking()
            .AnyAsync(
                s => s.ClaveConsola == consola.ClaveConsola &&
                     !s.Eliminado &&
                     s.FechaHoraFin == null,
                cancellationToken);

        if (existeSesionSinFinalizar)
        {
            throw new CotizacionConflictoException(
                "La consola ya tiene una sesión sin finalizar.");
        }
        var requierePagoPrevio = cotizacion.RequierePagoPrevio;
        var esTransferenciaPendiente =
            requierePagoPrevio &&
            solicitud.MetodoPago == "Transferencia";
        var estadoInicial = esTransferenciaPendiente
            ? "PendientePago"
            : "Activa";
        var fechaHoraInicio = esTransferenciaPendiente
            ? (DateTime?)null
            : DateTime.UtcNow;
        var sesionPreparada = new SesionJuego
        {
            ClaveConsola = consola.ClaveConsola,
            ClaveJornada = jornadasAbiertas[0],
            ClaveDesvelada = solicitud.ClaveDesvelada,

            ClaveTarifa = cotizacion.ClaveTarifa,
            ClavePromocion = cotizacion.ClavePromocion,
            ClavePrecioControlExtra = clavePrecioControlExtra,
            ModalidadSesion = cotizacion.Modalidad,
            EstadoSesion = estadoInicial,
            FechaHoraInicio = fechaHoraInicio,
            FechaHoraFin = null,
            DuracionContratadaMinutos = cotizacion.DuracionMinutos,
            TiempoPausadoMinutos = 0,
            FechaHoraInicioPausa = null,
            CantidadControles = cotizacion.CantidadControles,
            PrecioHoraAplicado = cotizacion.PrecioHoraAplicado,
            PrecioServicioAplicado = cotizacion.PrecioBase,
            PrecioControlExtraAplicado = precioControlExtraUnitario,

            Eliminado = false
        };
            if (!esTransferenciaPendiente)
        {
            var claveEstadoOcupada = await _context.EstadosConsola
                .AsNoTracking()
                .Where(e => !e.Eliminado && e.Nombre == "Ocupada")
                .Select(e => (int?)e.ClaveEstadoConsola)
                .SingleOrDefaultAsync(cancellationToken);
            if (claveEstadoOcupada is null)
            {
                throw new CotizacionConflictoException(
                    "No existe un estado de consola Ocupada válido.");
            }
            consola.ClaveEstadoConsola = claveEstadoOcupada.Value;
        }
        _context.SesionesJuego.Add(sesionPreparada);
        // Primer guardado: obtener la clave de la sesión.
        await _context.SaveChangesAsync(cancellationToken);
        // Segundo paso: registrar el pago inicial.
        if (requierePagoPrevio)
        {
            if (cotizacion.MontoAnticipo is null ||
                cotizacion.MontoAnticipo <= 0)
            {
                throw new CotizacionConflictoException(
                    "El monto del anticipo no es válido.");
            }
            var pago = new Pago
            {
                ClaveJornada = jornadasAbiertas[0],
                ClaveSesionJuego = sesionPreparada.ClaveSesionJuego,
                ClaveDesvelada = null,
                MontoPagado = cotizacion.MontoAnticipo.Value,
                MetodoPago = solicitud.MetodoPago!,
                EstadoVerificacionTransferencia =
                    solicitud.MetodoPago == "Transferencia"
                        ? "Pendiente"
                        : null,
                FechaHoraPago = DateTime.UtcNow,
                Eliminado = false
            };

            _context.Pagos.Add(pago);

            // Segundo guardado: persistir el pago.
            await _context.SaveChangesAsync(cancellationToken);
        }
        await transaccion.CommitAsync(cancellationToken);
        return new RegistrarSesionRespuestaDto(
            sesionPreparada.ClaveSesionJuego,
            sesionPreparada.ClaveConsola,
            sesionPreparada.ClaveJornada,
            sesionPreparada.ModalidadSesion,
            sesionPreparada.EstadoSesion,
            sesionPreparada.CantidadControles,
            sesionPreparada.DuracionContratadaMinutos,
            cotizacion.Total,
            cotizacion.RequierePagoPrevio,
            cotizacion.MontoAnticipo,
            solicitud.Modalidad == "Abierto" ? "NoAplica" :
            solicitud.MetodoPago == "Efectivo" ? "Pagado" : "Pendiente"
    );

    }
    private async Task<RegistrarSesionRespuestaDto>
    ContinuarSesionConEfectivoAsync(
        RegistrarSesionSolicitudDto solicitud,
        Consola consola,
        int claveJornadaActual,
        Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction transaccion,
        CancellationToken cancellationToken)
    {
        var sesion = await _context.SesionesJuego
            .FromSqlInterpolated($"""
            SELECT * FROM "SesionJuego"
            WHERE "ClaveSesionJuego" = {solicitud.ClaveSesionJuego!.Value}
            FOR UPDATE
            """)
            .SingleOrDefaultAsync(cancellationToken);
        if (sesion is null || sesion.Eliminado)
            throw new KeyNotFoundException("Sesión no encontrada.");
        if (sesion.ClaveConsola != consola.ClaveConsola ||
            sesion.EstadoSesion != "PendientePago" ||
            sesion.FechaHoraInicio != null ||
            sesion.FechaHoraFin != null ||
            sesion.ModalidadSesion == "Abierto")
        {
            throw new CotizacionConflictoException(
                "La sesión no puede continuarse.");
        }
        var existeTransferenciaRechazada = await _context.Pagos
            .AnyAsync(p =>
                p.ClaveSesionJuego == sesion.ClaveSesionJuego &&
                !p.Eliminado &&
                p.MetodoPago == "Transferencia" &&
                p.EstadoVerificacionTransferencia == "Rechazada",
                cancellationToken);
        if (!existeTransferenciaRechazada)
            throw new CotizacionConflictoException(
                "La sesión no tiene una transferencia rechazada.");

        var existeOtroPago = await _context.Pagos
            .AnyAsync(p =>
                p.ClaveSesionJuego == sesion.ClaveSesionJuego &&
                !p.Eliminado &&
                !(p.MetodoPago == "Transferencia" &&
                  p.EstadoVerificacionTransferencia == "Rechazada"),
                cancellationToken);
        if (existeOtroPago)
            throw new CotizacionConflictoException(
                "La sesión ya tiene otro pago registrado.");
        if (sesion.PrecioServicioAplicado is null ||
            sesion.PrecioServicioAplicado <= 0)
        {
            throw new CotizacionConflictoException(
                "El precio base de la sesión no es válido.");
        }
        var claveEstadoOcupada = await _context.EstadosConsola
            .Where(e => !e.Eliminado && e.Nombre == "Ocupada")
            .Select(e => (int?)e.ClaveEstadoConsola)
            .SingleOrDefaultAsync(cancellationToken);
        if (claveEstadoOcupada is null)
            throw new CotizacionConflictoException(
                "No existe un estado de consola Ocupada válido.");
        var montoBase = sesion.PrecioServicioAplicado.Value;
        var controlesExtra = Math.Max(0, sesion.CantidadControles - 2);
        var montoTotal = montoBase;
        if (controlesExtra > 0)
        {
            if (sesion.PrecioControlExtraAplicado is null)
                throw new CotizacionConflictoException(
                    "No existe un precio registrado para los controles extra.");

            montoTotal +=
                controlesExtra * sesion.PrecioControlExtraAplicado.Value;
        }
        sesion.EstadoSesion = "Activa";
        sesion.FechaHoraInicio = DateTime.UtcNow;
        consola.ClaveEstadoConsola = claveEstadoOcupada.Value;
        _context.Pagos.Add(new Pago
        {
            ClaveJornada = claveJornadaActual,
            ClaveSesionJuego = sesion.ClaveSesionJuego,
            ClaveDesvelada = null,
            MontoPagado = montoTotal,
            MetodoPago = "Efectivo",
            EstadoVerificacionTransferencia = null,
            FechaHoraPago = DateTime.UtcNow,
            Eliminado = false
        });
        await _context.SaveChangesAsync(cancellationToken);
        await transaccion.CommitAsync(cancellationToken);
        return new RegistrarSesionRespuestaDto(
            sesion.ClaveSesionJuego,
            sesion.ClaveConsola,
            sesion.ClaveJornada,
            sesion.ModalidadSesion,
            sesion.EstadoSesion,
            sesion.CantidadControles,
            sesion.DuracionContratadaMinutos,
            montoTotal,
            true,
            montoBase,
            "Pagado");
    }
}
