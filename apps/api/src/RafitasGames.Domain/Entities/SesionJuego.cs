using System;

namespace RafitasGames.Domain.Entities;

public class SesionJuego
{
    public int ClaveSesionJuego { get; set; }
    public int ClaveConsola { get; set; }
    public int ClaveJornada { get; set; }
    public int? ClaveDesvelada { get; set; }
    public int? ClaveTarifa { get; set; }
    public int? ClavePromocion { get; set; }
    public int? ClavePrecioControlExtra { get; set; }

    public string ModalidadSesion { get; set; } = string.Empty;
    public string EstadoSesion { get; set; } = string.Empty;

    public DateTime? FechaHoraInicio { get; set; }
    public DateTime? FechaHoraFin { get; set; }

    public int? DuracionContratadaMinutos { get; set; }
    public int TiempoPausadoMinutos { get; set; }
    public DateTime? FechaHoraInicioPausa { get; set; }

    public int CantidadControles { get; set; }

    public decimal? PrecioHoraAplicado { get; set; }
    public decimal? PrecioServicioAplicado { get; set; }
    public decimal? PrecioControlExtraAplicado { get; set; }

    public bool Eliminado { get; set; }
}