using System;

namespace RafitasGames.Domain.Entities;

public class ConteoEquipo
{
    public int ClaveConteoEquipo { get; set; }
    public int ClaveJornada { get; set; }
    public int ClaveTipoArticulo { get; set; }
    public int Cantidad { get; set; }
    public string TipoConteo { get; set; } = string.Empty;
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
