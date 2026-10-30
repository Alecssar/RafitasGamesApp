namespace RafitasGames.Application.Features.Jornadas.Exceptions;

public sealed class JornadaConflictoException : Exception
{
    public JornadaConflictoException(string mensaje)
        : base(mensaje)
    {
    }
}