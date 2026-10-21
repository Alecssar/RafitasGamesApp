using System;

namespace RafitasGames.Domain.Entities;

public class EstadoApartado
{
    public int ClaveEstadoApartado { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
