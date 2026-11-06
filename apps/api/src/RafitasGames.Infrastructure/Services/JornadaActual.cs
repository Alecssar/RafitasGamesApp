using Microsoft.EntityFrameworkCore;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services;

/// <summary>
/// Regla del local: todo se trabaja dentro de la jornada (turno) abierta.
/// Sin jornada abierta no se muestran ni se registran apartados, desveladas,
/// sesiones ni transferencias del día.
/// </summary>
public static class JornadaActual
{
    public const string MensajeSinJornada = "Primero abre la caja (Apertura de jornada).";

    public static Task<Jornada?> ObtenerAbiertaAsync(
        RafitasGamesDbContext context,
        CancellationToken cancellationToken = default) =>
        context.Jornadas
            .AsNoTracking()
            .Where(j => !j.Eliminado && j.FechaHoraCierre == null)
            .OrderByDescending(j => j.FechaHoraApertura)
            .FirstOrDefaultAsync(cancellationToken);

    /// <summary>Inicio (00:00 hora local, en UTC) del día en que se abrió la jornada.</summary>
    public static DateTime InicioDelDiaUtc(Jornada jornada)
    {
        var local = TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.SpecifyKind(jornada.FechaHoraApertura, DateTimeKind.Utc), TimeZoneInfo.Local);
        return TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(local.Date, DateTimeKind.Unspecified), TimeZoneInfo.Local);
    }
}
