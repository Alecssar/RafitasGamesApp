//Desvelada.cs
using System;

namespace RafitasGames.Domain.Entities;

public class Desvelada
{
    public int ClaveDesvelada { get; set; }
    public string NombreCliente { get; set; } = string.Empty;
    public string TelefonoCliente { get; set; } = string.Empty;
    public DateTime FechaHoraProgramada { get; set; }
    public DateTime? FechaHoraProgramadaOriginal { get; set; }
    public string EstadoDesvelada { get; set; } = string.Empty;
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
