
using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Consolas.Dtos;
using RafitasGames.Application.Features.Consolas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/consolas")]
public sealed class ConsolasController : ControllerBase
{
    private readonly IConsolaConsultaService _consolaService;

    public ConsolasController(IConsolaConsultaService consolaService)
    {
        _consolaService = consolaService;
    }

    [HttpGet]
    [ProducesResponseType(
        typeof(IReadOnlyList<ConsolasDto>),
        StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ConsolasDto>>> ObtenerTodas(
        CancellationToken cancellationToken)
    {
        var consolas = await _consolaService
            .ObtenerTodasAsync(cancellationToken);

        return Ok(consolas);
    }
}