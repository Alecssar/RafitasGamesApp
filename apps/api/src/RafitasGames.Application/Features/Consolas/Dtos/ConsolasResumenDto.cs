using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RafitasGames.Application.Features.Consolas.Dtos;

public sealed record ConsolasResumenDto(
    int TotalConsolas,
    int Disponibles,
    int Ocupadas,
    int Apartadas,
    int Pausadas
);
