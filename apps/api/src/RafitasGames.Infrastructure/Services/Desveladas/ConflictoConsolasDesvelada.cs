using Microsoft.EntityFrameworkCore;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

/// <summary>
/// Una desvelada dura de 9 p. m. a 9 a. m. (12 horas). Solo una desvelada Confirmada
/// protege sus consolas; una Pendiente no protege nada.
/// </summary>
internal static class ConflictoConsolasDesvelada
{
    public const int DuracionHoras = 12;
    private const string EstadoConfirmada = "Confirmada";

    public static Task<List<int>> ObtenerConsolasEnConflictoAsync(
        RafitasGamesDbContext context,
        List<int> clavesConsola,
        DateTime inicioUtc,
        int excluirClaveDesvelada,
        CancellationToken cancellationToken)
    {
        var desde = inicioUtc.AddHours(-DuracionHoras);
        var hasta = inicioUtc.AddHours(DuracionHoras);

        return context.DetallesDesvelada
            .AsNoTracking()
            .Where(d => !d.Eliminado && clavesConsola.Contains(d.ClaveConsola))
            .Join(
                context.Desveladas.Where(v =>
                    !v.Eliminado &&
                    v.EstadoDesvelada == EstadoConfirmada &&
                    v.ClaveDesvelada != excluirClaveDesvelada &&
                    v.FechaHoraProgramada > desde &&
                    v.FechaHoraProgramada < hasta),
                d => d.ClaveDesvelada,
                v => v.ClaveDesvelada,
                (d, v) => d.ClaveConsola)
            .Distinct()
            .ToListAsync(cancellationToken);
    }
}