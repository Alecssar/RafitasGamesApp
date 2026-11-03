namespace RafitasGames.Application.Features.Desveladas.Exceptions;

public sealed class DesveladaConflictoException : Exception
{
    public DesveladaConflictoException(string mensaje)
        : base(mensaje)
    {
    }
}
