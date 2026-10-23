using System;

namespace RafitasGames.Domain.Entities;

public class PrecioControlExtra
{
    public int ClavePrecioControlExtra { get; set; }
    public decimal PrecioPorControl { get; set; }
    public DateTime VigenciaDesde { get; set; }
    public DateTime? VigenciaHasta { get; set; }
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
