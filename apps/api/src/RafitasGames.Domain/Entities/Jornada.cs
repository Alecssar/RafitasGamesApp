using System;

namespace RafitasGames.Domain.Entities;

public class Jornada
{
    public int ClaveJornada { get; set; }
    public DateTime FechaHoraApertura { get; set; }
    public DateTime? FechaHoraCierre { get; set; }
    public decimal FondoInicial { get; set; }
    public bool Eliminado { get; set; }
}
