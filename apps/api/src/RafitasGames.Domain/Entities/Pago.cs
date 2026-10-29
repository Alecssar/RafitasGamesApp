//Pago.cs
using System;

namespace RafitasGames.Domain.Entities;

public class Pago
{
    public int ClavePago { get; set; }
    public int ClaveJornada { get; set; }
    public int? ClaveSesionJuego { get; set; }
    public int? ClaveDesvelada { get; set; }
    public decimal MontoPagado { get; set; }
    public string MetodoPago { get; set; } = string.Empty;
    public string? EstadoVerificacionTransferencia { get; set; }
    public DateTime FechaHoraPago { get; set; }
    public bool Eliminado { get; set; }
}
