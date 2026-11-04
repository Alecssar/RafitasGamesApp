namespace RafitasGames.Application.Features.Configuracion.Exceptions;

public sealed class ConfiguracionConflictoException : Exception
{
    public ConfiguracionConflictoException(string message)
        : base(message)
    {
    }
}