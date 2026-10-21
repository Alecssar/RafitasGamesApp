using System;

namespace RafitasGames.Domain.Entities;

public class Apartado
{
    public int ClaveApartado { get; set; }
    public int ClaveConsola { get; set; }
    public int ClaveEstadoApartado { get; set; }
    public string NombreCliente { get; set; } = string.Empty;
    public string TelefonoCliente { get; set; } = string.Empty;
    public DateTime FechaHoraReservada { get; set; }
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
