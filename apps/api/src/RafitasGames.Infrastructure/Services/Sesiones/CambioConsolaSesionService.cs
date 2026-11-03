using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;

// Una operación en Sesiones: no altera los servicios ni las entidades de Consolas.
public sealed class CambioConsolaSesionService : ICambioConsolaSesionService
{
    private readonly RafitasGamesDbContext _db;

    public CambioConsolaSesionService(RafitasGamesDbContext db) => _db = db;

    public async Task<OpcionesCambioConsolaRespuestaDto> ConsultarOpcionesAsync(
        int claveSesionJuego, CancellationToken cancellationToken = default)
    {
        if (claveSesionJuego <= 0)
            throw new ArgumentException("Clave de sesión inválida.");

        var sesion = await _db.SesionesJuego.AsNoTracking()
            .SingleOrDefaultAsync(s => s.ClaveSesionJuego == claveSesionJuego && !s.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Sesión no encontrada.");

        ValidarSesionModificable(sesion);

        var origen = await (
            from consola in _db.Consolas.AsNoTracking()
            join tipo in _db.TiposConsola.AsNoTracking()
                on consola.ClaveTipoConsola equals tipo.ClaveTipoConsola
            where consola.ClaveConsola == sesion.ClaveConsola && !consola.Eliminado && !tipo.Eliminado
            select new { consola.NumeroConsola, tipo.Nombre }
        ).SingleOrDefaultAsync(cancellationToken)
            ?? throw new CotizacionConflictoException("La consola original no está disponible.");

        var serieOrigen = ObtenerSerie(origen.Nombre);

        var disponibles = await (
            from consola in _db.Consolas.AsNoTracking()
            join tipo in _db.TiposConsola.AsNoTracking()
                on consola.ClaveTipoConsola equals tipo.ClaveTipoConsola
            join estado in _db.EstadosConsola.AsNoTracking()
                on consola.ClaveEstadoConsola equals estado.ClaveEstadoConsola
            where !consola.Eliminado && !tipo.Eliminado && !estado.Eliminado
                && consola.ClaveConsola != sesion.ClaveConsola
                && estado.Nombre == "Disponible"
            orderby consola.NumeroConsola
            select new { consola.ClaveConsola, consola.NumeroConsola, Tipo = tipo.Nombre }
        ).ToListAsync(cancellationToken);

        var destinos = disponibles.Select(c =>
        {
            // Un tipo desconocido nunca se anuncia como compatible.
            var serieDestino = IntentarObtenerSerie(c.Tipo);
            return new ConsolaDestinoCambioDto(
                c.ClaveConsola, c.NumeroConsola, c.Tipo,
                serieDestino ?? "Desconocida",
                serieDestino != null && EsCompatible(serieOrigen, serieDestino));
        }).ToList();

        return new OpcionesCambioConsolaRespuestaDto(
            sesion.ClaveSesionJuego, sesion.ClaveConsola,
            origen.NumeroConsola, serieOrigen, destinos);
    }

    public async Task<ConsultarSesionRespuestaDto> CambiarAsync(
        int claveSesionJuego, CambiarConsolaSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);
        if (claveSesionJuego <= 0 || solicitud.ClaveConsolaOrigenEsperada <= 0 ||
            solicitud.ClaveConsolaDestino <= 0 ||
            solicitud.ClaveConsolaOrigenEsperada == solicitud.ClaveConsolaDestino)
            throw new ArgumentException("Identificadores de consola inválidos.");

        try
        {
            return await CambiarTransaccionalAsync(claveSesionJuego, solicitud, cancellationToken);
        }
        catch (PostgresException ex) when (EsConflictoTransaccional(ex))
        {
            throw new CotizacionConflictoException(
                "Otra operación modificó las consolas. Actualiza y vuelve a intentar.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg && EsConflictoTransaccional(pg))
        {
            throw new CotizacionConflictoException(
                "Conflicto de concurrencia durante el cambio de consola.");
        }
    }

    private async Task<ConsultarSesionRespuestaDto> CambiarTransaccionalAsync(
        int claveSesionJuego, CambiarConsolaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        await using var tx = await _db.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        var sesion = await _db.SesionesJuego.FromSqlInterpolated($"""
            SELECT * FROM "SesionJuego"
            WHERE "ClaveSesionJuego" = {claveSesionJuego}
            FOR UPDATE
            """).SingleOrDefaultAsync(cancellationToken)
            ?? throw new KeyNotFoundException("Sesión no encontrada.");

        ValidarSesionModificable(sesion);
        if (sesion.ClaveConsola != solicitud.ClaveConsolaOrigenEsperada)
            throw new CotizacionConflictoException(
                "La sesión ya cambió de consola. Actualiza la pantalla.");

        // Bloqueo determinista de ambas filas; la comprobación se repite dentro de la transacción.
        var consolas = await _db.Consolas.FromSqlInterpolated($"""
            SELECT * FROM "Consola"
            WHERE "ClaveConsola" = {solicitud.ClaveConsolaOrigenEsperada}
               OR "ClaveConsola" = {solicitud.ClaveConsolaDestino}
            ORDER BY "ClaveConsola" FOR UPDATE
            """).ToListAsync(cancellationToken);

        var origen = consolas.SingleOrDefault(c => c.ClaveConsola == solicitud.ClaveConsolaOrigenEsperada);
        var destino = consolas.SingleOrDefault(c => c.ClaveConsola == solicitud.ClaveConsolaDestino);
        if (origen == null || destino == null || origen.Eliminado || destino.Eliminado)
            throw new CotizacionConflictoException("Consola de origen o destino inexistente.");

        var estados = await _db.EstadosConsola.AsNoTracking()
            .Where(e => !e.Eliminado &&
                (e.Nombre == "Disponible" || e.Nombre == "Ocupada" || e.Nombre == "Pausada"))
            .ToListAsync(cancellationToken);
        int Clave(string nombre) => estados.SingleOrDefault(e => e.Nombre == nombre)?.ClaveEstadoConsola
            ?? throw new CotizacionConflictoException($"No existe el estado {nombre}.");

        var estadoSesion = sesion.EstadoSesion == "Pausada" ? "Pausada" : "Ocupada";
        if (origen.ClaveEstadoConsola != Clave(estadoSesion))
            throw new CotizacionConflictoException(
                "El estado de la consola de origen no coincide con la sesión.");
        if (destino.ClaveEstadoConsola != Clave("Disponible"))
            throw new CotizacionConflictoException("La consola de destino ya no está disponible.");

        var tipos = await _db.TiposConsola.AsNoTracking()
            .Where(t => !t.Eliminado &&
                (t.ClaveTipoConsola == origen.ClaveTipoConsola ||
                 t.ClaveTipoConsola == destino.ClaveTipoConsola))
            .ToListAsync(cancellationToken);
        var tipoOrigen = tipos.SingleOrDefault(t => t.ClaveTipoConsola == origen.ClaveTipoConsola);
        var tipoDestino = tipos.SingleOrDefault(t => t.ClaveTipoConsola == destino.ClaveTipoConsola);
        if (tipoOrigen is null || tipoDestino is null ||
            !EsCompatible(ObtenerSerie(tipoOrigen.Nombre), ObtenerSerie(tipoDestino.Nombre)))
            throw new CotizacionConflictoException(
                "Solo se permite S a S, X a X o X a S. Nunca S a X.");

        var destinoConSesion = await _db.SesionesJuego.AsNoTracking().AnyAsync(s =>
            s.ClaveConsola == destino.ClaveConsola && !s.Eliminado &&
            s.FechaHoraFin == null,
            cancellationToken);
        if (destinoConSesion)
            throw new CotizacionConflictoException(
                "La consola de destino ya tiene una sesión sin finalizar.");

        // Un único commit mueve la sesión y cambia los estados de ambas consolas.
        // Se conservan tiempos, pausas, jornada, controles, modalidad y precios aplicados.
        sesion.ClaveConsola = destino.ClaveConsola;
        origen.ClaveEstadoConsola = Clave("Disponible");
        destino.ClaveEstadoConsola = Clave(estadoSesion);

        await _db.SaveChangesAsync(cancellationToken);
        await tx.CommitAsync(cancellationToken);

        return new ConsultarSesionRespuestaDto(
            sesion.ClaveSesionJuego, sesion.ClaveConsola, sesion.ClaveJornada,
            sesion.ModalidadSesion, sesion.EstadoSesion, sesion.FechaHoraInicio,
            sesion.FechaHoraFin, sesion.DuracionContratadaMinutos,
            sesion.TiempoPausadoMinutos, sesion.FechaHoraInicioPausa,
            sesion.CantidadControles);
    }

    private static void ValidarSesionModificable(RafitasGames.Domain.Entities.SesionJuego sesion)
    {
        if (sesion.Eliminado || sesion.FechaHoraInicio is null ||
            sesion.FechaHoraFin is not null ||
            (sesion.EstadoSesion != "Activa" && sesion.EstadoSesion != "Pausada") ||
            (sesion.EstadoSesion == "Pausada") != sesion.FechaHoraInicioPausa.HasValue)
            throw new CotizacionConflictoException(
                "Solo puede cambiarse una sesión activa o pausada válida.");
    }

    private static bool EsConflictoTransaccional(PostgresException ex) =>
        ex.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected;

    private static string ObtenerSerie(string nombre) => IntentarObtenerSerie(nombre)
        ?? throw new CotizacionConflictoException("Tipo de consola no reconocido.");

    private static string? IntentarObtenerSerie(string nombre) =>
        nombre.Equals("Xbox Series S", StringComparison.OrdinalIgnoreCase) ? "S" :
        nombre.Equals("Xbox Series X", StringComparison.OrdinalIgnoreCase) ? "X" : null;

    private static bool EsCompatible(string origen, string destino) =>
        origen is "S" or "X" && destino is "S" or "X" &&
        !(origen == "S" && destino == "X");
}
