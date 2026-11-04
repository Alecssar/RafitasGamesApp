using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;


namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record RegistrarSesionSolicitudDto(
    int ClaveConsola,
    string Modalidad,
    int CantidadControles,
    int? DuracionMinutos,
    int? ClavePromocion,
    int? ClaveDesvelada = null
);
