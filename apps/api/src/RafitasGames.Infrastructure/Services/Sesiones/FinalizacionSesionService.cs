
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Sesiones;
public sealed class FinalizacionSesionService
    : IFinalizacionSesionService
{
    private readonly RafitasGamesDbContext _context;
    public FinalizacionSesionService(
        RafitasGamesDbContext context)
    {
        _context = context;
    }
    public async Task<ConsultarSesionRespuestaDto> FinalizarAsync(
        int claveSesionJuego,
       CancellationToken cancellationToken = default)
    {
        // 1. Validar identificador.
        if (claveSesionJuego <= 0)
            throw new ArgumentException(
                "Clave de sesión inválida.");
        // 2. Consultar la sesión real.
        var sesion = await _context.SesionesJuego
            .AsNoTracking()
            .SingleOrDefaultAsync(
                s => s.ClaveSesionJuego == claveSesionJuego &&
                     !s.Eliminado,
                cancellationToken);
        if (sesion is null)
            throw new KeyNotFoundException(
                "Sesión no encontrada.");
        // 3. Validar estado.
        if (sesion.FechaHoraFin is not null ||
            sesion.EstadoSesion is not ("Activa" or "Pausada"))
        {
            throw new CotizacionConflictoException(
                "La sesión no puede finalizarse en su estado actual.");
        }
        if (sesion.FechaHoraInicio is null)
        {
            throw new CotizacionConflictoException(
                "La sesión no tiene una fecha de inicio válida.");
        }
        // 4. Comprobar coherencia de pausa.
        if ((sesion.EstadoSesion == "Pausada" &&
             sesion.FechaHoraInicioPausa is null) ||
            (sesion.EstadoSesion == "Activa" &&
             sesion.FechaHoraInicioPausa is not null))
        {
            throw new CotizacionConflictoException(
                "El estado de pausa de la sesión es inconsistente.");
        }
        // 5. Pendiente de integración con Caja.
        // No cerrar ni liberar la consola sin validar el cobro.
        throw new CotizacionConflictoException(
            "Finalización pendiente de integración con Caja/Pagos.");
    }
}