using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record CotizarSesionRespuestaDto(
    int ClaveConsola,
    string Modalidad,
    int? DuracionMinutos,
    int? ClaveTarifa,
    int? ClavePromocion,
    int CantidadControles,
    int ControlesIncluidos,
    int ControlesExtra,
    decimal? PrecioHoraAplicado,
    decimal? PrecioBase,
    decimal PrecioControlesExtra,
    decimal? Total,
    bool RequierePagoPrevio
);