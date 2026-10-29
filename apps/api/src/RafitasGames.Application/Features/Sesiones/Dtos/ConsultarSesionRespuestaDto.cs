using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Sesiones.Dtos;
public sealed record ConsultarSesionRespuestaDto(
    int ClaveSesionJuego,
    int ClaveConsola,
    int ClaveJornada,
    string ModalidadSesion,
    string EstadoSesion,
    DateTime? FechaHoraInicio,
    DateTime? FechaHoraFin,
    int? DuracionContratadaMinutos,
    int TiempoPausadoMinutos,
    DateTime? FechaHoraInicioPausa,
    int CantidadControles
);