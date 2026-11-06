using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record RegistrarSesionRespuestaDto(
    int ClaveSesionJuego,
    int ClaveConsola,
    int ClaveJornada,
    string Modalidad,
    string EstadoSesion,
    int CantidadControles,
    int? DuracionMinutos,
    decimal? Total,
    bool RequierePagoPrevio,
    decimal? MontoAnticipo,
    string EstadoPago
);