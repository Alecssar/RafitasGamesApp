using System;

namespace RafitasGames.Domain.Entities;

public class ConfiguracionSistema
{
    public string ClaveConfiguracion { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string Valor { get; set; } = string.Empty;
    public string TipoDato { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public DateTime FechaUltimaModificacion { get; set; }
}
