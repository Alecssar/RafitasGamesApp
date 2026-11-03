namespace RafitasGames.Application.Features.Apartados.Exceptions;

public sealed class ApartadoConflictoException : Exception
{
    public ApartadoConflictoException(string mensaje)
        : base(mensaje)
    {
    }
}
