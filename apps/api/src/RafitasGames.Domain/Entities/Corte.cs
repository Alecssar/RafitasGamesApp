using System;

namespace RafitasGames.Domain.Entities;

public class Corte
{
    public int ClaveCorte { get; set; }
    public int ClaveJornada { get; set; }
    public decimal EfectivoEsperado { get; set; }
    public decimal EfectivoContado { get; set; }
    public decimal? EfectivoFinalCaja { get; set; }
    public DateTime FechaHoraPrecorte { get; set; }
    public DateTime? FechaHoraConfirmacion { get; set; }
    public bool Eliminado { get; set; }
}
