using System.Threading;
using System.Threading.Tasks;
using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;
public interface IPausaReanudacionSesionService
{
    Task<ConsultarSesionRespuestaDto> PausarAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
    Task<ConsultarSesionRespuestaDto> ReanudarAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
}