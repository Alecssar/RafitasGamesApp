using System.Threading;
using System.Threading.Tasks;
using RafitasGames.Application.Features.Sesiones.Dtos;
namespace RafitasGames.Application.Features.Sesiones.Interfaces;
public interface IConsultaSesionService
{
    Task<ConsultarSesionRespuestaDto> ObtenerPorClaveAsync(
        int claveSesionJuego,
        CancellationToken cancellationToken = default);
    Task<ConsultarSesionRespuestaDto> ObtenerActivaPorConsolaAsync(int claveConsola, CancellationToken cancellationToken = default);
}