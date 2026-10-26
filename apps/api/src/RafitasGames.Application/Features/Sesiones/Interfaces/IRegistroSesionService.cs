
using System.Threading;
using System.Threading.Tasks;
using RafitasGames.Application.Features.Sesiones.Dtos;

namespace RafitasGames.Application.Features.Sesiones.Interfaces;

public interface IRegistroSesionService
{
    Task<RegistrarSesionRespuestaDto> RegistrarAsync(
        RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken = default);
}
