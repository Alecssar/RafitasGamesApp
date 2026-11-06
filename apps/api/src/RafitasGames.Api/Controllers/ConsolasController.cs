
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


    [HttpGet("{id:int}")]
    [ProducesResponseType(
        typeof(ConsolasDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ConsolasDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var consola = await _consolaService
            .ObtenerPorIdAsync(id, cancellationToken);

        if (consola is null)
        {
            return NotFound();
        }

        return Ok(consola);
    }

    [HttpGet("resumen")]
    [ProducesResponseType(
        typeof(ConsolasResumenDto),
        StatusCodes.Status200OK)]
    public async Task<ActionResult<ConsolasResumenDto>> ObtenerResumen(
        CancellationToken cancellationToken)
    {
        var resumen = await _consolaService
            .ObtenerResumenAsync(cancellationToken);

        return Ok(resumen);
    }

    public sealed record AsignarTipoSolicitud(int ClaveTipoConsola);

    /// <summary>El encargado elige si la consola se usa como Series S o Series X.</summary>
    [HttpPost("{id:int}/tipo")]
    [ProducesResponseType(typeof(ConsolasDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsolasDto>> AsignarTipo(
        int id,
        [FromBody] AsignarTipoSolicitud solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _consolaService.AsignarTipoAsync(id, solicitud.ClaveTipoConsola, cancellationToken));
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (InvalidOperationException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }
}