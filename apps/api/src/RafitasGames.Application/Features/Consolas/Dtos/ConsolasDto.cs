//ConsolasDto.cs
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Consolas.Dtos;

public sealed record ConsolasDto(
    int ClaveConsola,
    int NumeroConsola,
    string TipoConsola,
    string EstadoConsola
);
