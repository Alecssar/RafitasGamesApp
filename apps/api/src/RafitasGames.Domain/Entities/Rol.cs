using System;

namespace RafitasGames.Domain.Entities;

public class Rol
{
    public int ClaveRol { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string ContraseniaHash { get; set; } = string.Empty;
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
