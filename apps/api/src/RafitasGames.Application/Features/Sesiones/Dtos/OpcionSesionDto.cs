using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Sesiones.Dtos;
public sealed record OpcionSesionDto(
    string Modalidad,
    string Etiqueta,
    int? DuracionMinutos,
    int? ClaveTarifa,
    int? ClavePromocion,
    decimal? PrecioBase,
    decimal? PrecioHora
);