using Microsoft.EntityFrameworkCore;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

/// <summary>
/// Las sesiones de una desvelada no llevan reloj: se liberan solas a la hora
/// de apertura del día siguiente (9:00, o 12:00 si ese día es domingo).
/// No generan cobro porque la desvelada ya se pagó.
/// Se ejecuta al consultar las consolas, así no hace falta un proceso aparte.
/// </summary>
public static class LiberacionDesveladas
{
    /// <summary>Hora (UTC) en que se libera una desvelada programada en <paramref name="programadaUtc"/>.</summary>
    public static DateTime HoraLiberacionUtc(DateTime programadaUtc)
    {
        var local = TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.SpecifyKind(programadaUtc, DateTimeKind.Utc), TimeZoneInfo.Local);
        var siguiente = local.Date.AddDays(1);
        var hora = siguiente.DayOfWeek == DayOfWeek.Sunday ? 12 : 9;
        var liberacionLocal = DateTime.SpecifyKind(siguiente.AddHours(hora), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(liberacionLocal, TimeZoneInfo.Local);
    }

    public static async Task LiberarVencidasAsync(
        RafitasGamesDbContext context,
        CancellationToken cancellationToken = default)
    {
        var ahora = DateTime.UtcNow;

        var pendientes = await context.SesionesJuego
            .Where(s => !s.Eliminado &&
                        s.ClaveDesvelada != null &&
                        (s.EstadoSesion == "Activa" || s.EstadoSesion == "Pausada"))
            .Join(context.Desveladas,
                s => s.ClaveDesvelada,
                d => (int?)d.ClaveDesvelada,
                (s, d) => new { Sesion = s, d.FechaHoraProgramada })
            .ToListAsync(cancellationToken);

        var vencidas = pendientes
            .Where(x => ahora >= HoraLiberacionUtc(x.FechaHoraProgramada))
            .Select(x => x.Sesion)
            .ToList();
        if (vencidas.Count == 0)
            return;

        var disponible = await context.EstadosConsola
            .Where(e => e.Nombre == "Disponible" && !e.Eliminado)
            .Select(e => (int?)e.ClaveEstadoConsola)
            .SingleOrDefaultAsync(cancellationToken);
        if (disponible is null)
            return;

        var clavesConsola = vencidas.Select(s => s.ClaveConsola).ToList();
        var consolas = await context.Consolas
            .Where(c => clavesConsola.Contains(c.ClaveConsola))
            .ToListAsync(cancellationToken);

        foreach (var sesion in vencidas)
        {
            if (sesion.EstadoSesion == "Pausada" && sesion.FechaHoraInicioPausa is not null)
            {
                sesion.TiempoPausadoMinutos += (int)Math.Ceiling(
                    (ahora - sesion.FechaHoraInicioPausa.Value).TotalMinutes);
                sesion.FechaHoraInicioPausa = null;
            }
            sesion.EstadoSesion = "Finalizada";
            sesion.FechaHoraFin = ahora;
            var consola = consolas.FirstOrDefault(c => c.ClaveConsola == sesion.ClaveConsola);
            if (consola is not null)
                consola.ClaveEstadoConsola = disponible.Value;
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}
