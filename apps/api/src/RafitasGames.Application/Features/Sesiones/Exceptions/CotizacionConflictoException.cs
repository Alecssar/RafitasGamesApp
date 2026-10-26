using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;


namespace RafitasGames.Application.Features.Sesiones.Exceptions;

public sealed class CotizacionConflictoException : Exception
{
    public CotizacionConflictoException(string mensaje)
        : base(mensaje)
    {
    }
}