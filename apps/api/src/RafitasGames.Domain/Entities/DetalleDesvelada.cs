//DetalleDesvelada.cs

namespace RafitasGames.Domain.Entities;

public class DetalleDesvelada
{
    public int ClaveDetalleDesvelada { get; set; }
    public int ClaveDesvelada { get; set; }
    public int ClaveConsola { get; set; }
    public int ClaveTarifa { get; set; }
    public int CantidadPersonas { get; set; }
    public decimal PrecioPorPersonaAplicado { get; set; }
    public bool Eliminado { get; set; }
}
