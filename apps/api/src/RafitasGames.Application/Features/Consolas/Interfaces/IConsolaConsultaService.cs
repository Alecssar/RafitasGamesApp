using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using RafitasGames.Application.Features.Consolas.Dtos;
namespace RafitasGames.Application.Features.Consolas.Interfaces;
public interface IConsolaConsultaService
{
    Task<IReadOnlyList<ConsolasDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default);
    Task<ConsolasDto?> ObtenerPorIdAsync(
        int claveConsola,
        CancellationToken cancellationToken = default);
    Task<ConsolasResumenDto> ObtenerResumenAsync(
     CancellationToken cancellationToken = default);
}


//IConsolaConsultaService