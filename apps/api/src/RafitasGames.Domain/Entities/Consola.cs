using System;

namespace RafitasGames.Domain.Entities;

public class Consola
{
    public int ClaveConsola { get; set; }
    public int ClaveTipoConsola { get; set; }
    public int ClaveEstadoConsola { get; set; }
    public int NumeroConsola { get; set; }
    public DateTime FechaRegistro { get; set; }
    public bool Eliminado { get; set; }
}
