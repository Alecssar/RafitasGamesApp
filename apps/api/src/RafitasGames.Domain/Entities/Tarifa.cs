using System;

namespace RafitasGames.Domain.Entities;

public class Tarifa
{
    public int ClaveTarifa { get; set; }
    public int ClaveTipoConsola { get; set; }
    public int ClaveTipoServicio { get; set; }
    public decimal Precio { get; set; }
    public DateTime VigenciaDesde { get; set; }
    public DateTime? VigenciaHasta { get; set; }
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
