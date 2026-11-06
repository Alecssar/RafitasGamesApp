using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;

public sealed class ControlesSesionService : IControlesSesionService
{
    private const int MaximoControles = 5;
    private const int ControlesIncluidos = 2;
    private readonly RafitasGamesDbContext _context;

    public ControlesSesionService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<CotizarControlesRespuestaDto> CotizarAdicionAsync(
        int claveSesionJuego,
        int cantidadAgregar,
        CancellationToken cancellationToken = default)
    {
        ValidarParametros(claveSesionJuego, cantidadAgregar);
        var sesion = await _context.SesionesJuego
            .AsNoTracking()
            .SingleOrDefaultAsync(s => s.ClaveSesionJuego == claveSesionJuego && !s.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Sesión no encontrada.");

        ValidarSesion(sesion, cantidadAgregar);
        await ValidarJornadaAsync(sesion.ClaveJornada, cancellationToken);
        var precio = await ObtenerPrecioAsync(sesion, DateTime.UtcNow, cancellationToken);
        return CrearCotizacion(sesion, cantidadAgregar, precio.Precio);
    }

    public async Task<ConsultarSesionRespuestaDto> AgregarAsync(
        int claveSesionJuego,
        AgregarControlesSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);
        ValidarParametros(claveSesionJuego, solicitud.CantidadAgregar);
        if (solicitud.CantidadEsperada is < 1 or > MaximoControles)
            throw new ArgumentException("Cantidad inicial de controles inválida.");
        if (solicitud.ImporteAdicionalConfirmado < 0)
            throw new ArgumentException("El importe confirmado no puede ser negativo.");

        try
        {
            await using var transaccion = await _context.Database
                .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
            // Consistente con finalizar/pausar: bloquear primero la sesión.
            var sesion = await _context.SesionesJuego
                .FromSqlInterpolated($"""
                    SELECT * FROM "SesionJuego"
                    WHERE "ClaveSesionJuego" = {claveSesionJuego}
                    FOR UPDATE
                    """)
                .SingleOrDefaultAsync(cancellationToken);
            if (sesion is null || sesion.Eliminado)
                throw new KeyNotFoundException("Sesión no encontrada.");

            ValidarSesion(sesion, solicitud.CantidadAgregar);
            if (sesion.CantidadControles != solicitud.CantidadEsperada)
                throw new CotizacionConflictoException(
                    "La cantidad de controles cambió. Consulta nuevamente antes de confirmar.");

            await ValidarJornadaAsync(sesion.ClaveJornada, cancellationToken);
            var precio = await ObtenerPrecioAsync(sesion, DateTime.UtcNow, cancellationToken);
            var cotizacion = CrearCotizacion(sesion, solicitud.CantidadAgregar, precio.Precio);
            if (cotizacion.ImporteAdicional != solicitud.ImporteAdicionalConfirmado)
                throw new CotizacionConflictoException(
                    "El precio de los controles cambió. Consulta la nueva cotización.");

            // Sólo capturar precio vigente al crear el primer control extra.
            // Las siguientes adiciones conservan el precio acordado de la sesión.
            if (sesion.CantidadControles <= ControlesIncluidos &&
                cotizacion.CantidadResultante > ControlesIncluidos)
            {
                sesion.ClavePrecioControlExtra = precio.ClavePrecio;
                sesion.PrecioControlExtraAplicado = precio.Precio;
            }
            sesion.CantidadControles = cotizacion.CantidadResultante;
            // Fijo / Promoción ya se pagaron por adelantado: el control extra se cobra
            // en este momento (efectivo). En Tiempo abierto se suma al cierre.
            if (sesion.ModalidadSesion != "Abierto" && cotizacion.ImporteAdicional > 0)
            {
                var metodo = solicitud.MetodoPago == "Transferencia" ? "Transferencia" : "Efectivo";
                _context.Pagos.Add(new Pago
                {
                    ClaveJornada = sesion.ClaveJornada,
                    ClaveSesionJuego = sesion.ClaveSesionJuego,
                    ClaveDesvelada = null,
                    MontoPagado = cotizacion.ImporteAdicional,
                    MetodoPago = metodo,
                    // La transferencia la verifica el dueño; el juego no se detiene.
                    EstadoVerificacionTransferencia = metodo == "Transferencia" ? "Pendiente" : null,
                    FechaHoraPago = DateTime.UtcNow,
                    Eliminado = false
                });
            }
            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);
            return new ConsultarSesionRespuestaDto(
                sesion.ClaveSesionJuego,
                sesion.ClaveConsola,
                sesion.ClaveJornada,
                sesion.ModalidadSesion,
                sesion.EstadoSesion,
                sesion.FechaHoraInicio,
                sesion.FechaHoraFin,
                sesion.DuracionContratadaMinutos,
                sesion.TiempoPausadoMinutos,
                sesion.FechaHoraInicioPausa,
                sesion.CantidadControles
            );
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia. Consulta los controles antes de reintentar.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new CotizacionConflictoException(
                "Conflicto al actualizar controles. Consulta el estado antes de reintentar.");
        }
    }

    private static void ValidarParametros(int claveSesionJuego, int cantidadAgregar)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");
        if (cantidadAgregar is < 1 or > MaximoControles)
            throw new ArgumentException("Debes agregar entre 1 y 5 controles.");
    }

    private static void ValidarSesion(SesionJuego sesion, int cantidadAgregar)
    {
        if (sesion.FechaHoraFin is not null ||
            sesion.EstadoSesion is not ("Activa" or "Pausada"))
            throw new CotizacionConflictoException(
                "Sólo se pueden agregar controles a sesiones activas o pausadas.");
        if (sesion.CantidadControles is < 1 or > MaximoControles)
            throw new CotizacionConflictoException("Cantidad de controles inconsistente.");
        if (sesion.CantidadControles + cantidadAgregar > MaximoControles)
            throw new CotizacionConflictoException("Máximo 5 controles por sesión.");
        if (sesion.CantidadControles > ControlesIncluidos &&
            (sesion.PrecioControlExtraAplicado is null or <= 0))
            throw new CotizacionConflictoException(
                "La sesión no tiene un precio válido para los controles adicionales.");
    }

    private async Task ValidarJornadaAsync(int claveJornada, CancellationToken cancellationToken)
    {
        var abierta = await _context.Jornadas.AsNoTracking().AnyAsync(
            j => j.ClaveJornada == claveJornada && !j.Eliminado &&
                 j.FechaHoraCierre == null, cancellationToken);
        if (!abierta)
            throw new CotizacionConflictoException("La jornada de la sesión no está abierta.");
    }

    private async Task<(int? ClavePrecio, decimal Precio)> ObtenerPrecioAsync(
        SesionJuego sesion, DateTime ahora, CancellationToken cancellationToken)
    {
        if (sesion.CantidadControles > ControlesIncluidos)
            return (sesion.ClavePrecioControlExtra, sesion.PrecioControlExtraAplicado!.Value);

        var vigente = await _context.PreciosControlExtra.AsNoTracking()
            .Where(p => !p.Eliminado && p.VigenciaDesde <= ahora &&
                        (p.VigenciaHasta == null || p.VigenciaHasta >= ahora))
            .OrderByDescending(p => p.VigenciaDesde)
            .Select(p => new { p.ClavePrecioControlExtra, p.PrecioPorControl })
            .FirstOrDefaultAsync(cancellationToken);

        // Es válido agregar un control incluido sin que exista precio vigente.
        // Sólo exigimos una tarifa si la operación sobrepasa los 2 incluidos.
        return vigente is null ? (null, 0m) : (vigente.ClavePrecioControlExtra, vigente.PrecioPorControl);
    }

    private static CotizarControlesRespuestaDto CrearCotizacion(
        SesionJuego sesion, int cantidadAgregar, decimal precio)
    {
        var anterior = Math.Max(0, sesion.CantidadControles - ControlesIncluidos);
        var resultante = sesion.CantidadControles + cantidadAgregar;
        var extrasNuevos = Math.Max(0, resultante - ControlesIncluidos);
        if (extrasNuevos > 0 && precio <= 0)
            throw new CotizacionConflictoException(
                "No existe precio de controles extra vigente o válido.");
        var totalAntes = decimal.Round(anterior * precio, 2, MidpointRounding.AwayFromZero);
        var totalDespues = decimal.Round(extrasNuevos * precio, 2, MidpointRounding.AwayFromZero);
        return new CotizarControlesRespuestaDto(
            sesion.ClaveSesionJuego,
            sesion.CantidadControles,
            cantidadAgregar,
            resultante,
            precio,
            totalDespues - totalAntes,
            totalDespues
        );
    }
}
