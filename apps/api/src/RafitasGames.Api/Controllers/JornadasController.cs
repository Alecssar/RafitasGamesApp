using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Jornadas.Dtos;
using RafitasGames.Application.Features.Jornadas.Exceptions;
using RafitasGames.Application.Features.Jornadas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/jornadas")]
public sealed class JornadasController : ControllerBase
{
    private readonly IJornadaService _jornadaService;

    public JornadasController(IJornadaService jornadaService)
    {
        _jornadaService = jornadaService;
    }

    [HttpGet("actual")]
    [ProducesResponseType(
        typeof(JornadaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status404NotFound)]
    public async Task<ActionResult<JornadaDto>> ObtenerActual(
        CancellationToken cancellationToken)
    {
        var jornada = await _jornadaService
            .ObtenerActualAsync(cancellationToken);

        if (jornada is null)
        {
            return Problem(
                detail: "No hay una jornada abierta.",
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(jornada);
    }

    [HttpGet("articulos")]
    [ProducesResponseType(
        typeof(IReadOnlyList<ArticuloDto>),
        StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ArticuloDto>>> ObtenerArticulos(
        CancellationToken cancellationToken)
    {
        var articulos = await _jornadaService
            .ObtenerArticulosAsync(cancellationToken);

        return Ok(articulos);
    }

    [HttpPost("apertura")]
    [ProducesResponseType(
        typeof(JornadaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status400BadRequest)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status404NotFound)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status409Conflict)]
    public async Task<ActionResult<JornadaDto>> Abrir(
        [FromBody] AbrirJornadaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var jornada = await _jornadaService
                .AbrirAsync(solicitud, cancellationToken);

            return Ok(jornada);
        }
        catch (ArgumentException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status400BadRequest);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status404NotFound);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }
}