using System.Threading.Tasks;
namespace RafitasGames.Application.Features.Sesiones.Dtos;
public sealed record RegistrarSesionSolicitudDto(
    int ClaveConsola,
    string Modalidad,
    int CantidadControles,
    int? DuracionMinutos,
    int? ClavePromocion,
    string? MetodoPago,
    int? ClaveSesionJuego,
    int? ClaveDesvelada = null
);