using System;

namespace RafitasGames.Domain.Entities;

public class Retiro
{
    public int ClaveRetiro { get; set; }
    public int ClaveJornada { get; set; }
    public decimal MontoRetirado { get; set; }
    public string Motivo { get; set; } = string.Empty;
    public DateTime FechaHoraRetiro { get; set; }
    public bool Eliminado { get; set; }
}
