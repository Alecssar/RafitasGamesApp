
using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;
public interface IConsultaOpcionesSesionService
{
    Task<IReadOnlyList<OpcionSesionDto>> ObtenerOpcionesAsync(
        int claveConsola,
        CancellationToken cancellationToken = default);
}