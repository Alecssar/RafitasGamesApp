using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Sesiones.Dtos;
public sealed record MonitoreoSesionRespuestaDto(
    int ClaveSesionJuego,
    int ClaveConsola,
    string Modalidad,
    string EstadoSesion,
    DateTime FechaHoraConsulta,
    int? DuracionContratadaMinutos,
    long TiempoTranscurridoSegundos,
    long TiempoPausadoSegundosEstimado,
    long TiempoEfectivoSegundos,
    long? TiempoRestanteSegundos,
    int CantidadControles,
    int? ClaveDesvelada = null,
    DateTime? LiberacionDesvelada = null
);