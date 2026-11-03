using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Apartados.Dtos;
using RafitasGames.Application.Features.Apartados.Exceptions;
using RafitasGames.Application.Features.Apartados.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/apartados")]
public sealed class ApartadosController : ControllerBase
{
    private readonly IApartadoService _apartadoService;

    public ApartadosController(IApartadoService apartadoService)
    {
        _apartadoService = apartadoService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ApartadoDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<ApartadoDto>>> ObtenerTodos(
        CancellationToken cancellationToken)
    {
        return Ok(await _apartadoService.ObtenerTodosAsync(cancellationToken));
    }

    [HttpGet("{claveApartado:int}")]
    [ProducesResponseType(typeof(ApartadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ApartadoDto>> ObtenerPorId(
        int claveApartado,
        CancellationToken cancellationToken)
    {
        var apartado = await _apartadoService
            .ObtenerPorIdAsync(claveApartado, cancellationToken);

        if (apartado is null)
        {
            return Problem(
                detail: "Apartado no encontrado.",
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(apartado);
    }

    [HttpPost]
    [ProducesResponseType(typeof(ApartadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApartadoDto>> Crear(
        [FromBody] CrearApartadoSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _apartadoService.CrearAsync(solicitud, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (ApartadoConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }

    [HttpPost("{claveApartado:int}/atender")]
    [ProducesResponseType(typeof(ApartadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApartadoDto>> Atender(
        int claveApartado,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _apartadoService.AtenderAsync(claveApartado, cancellationToken));
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (ApartadoConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }

    [HttpPost("{claveApartado:int}/liberar")]
    [ProducesResponseType(typeof(ApartadoDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ApartadoDto>> Liberar(
        int claveApartado,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _apartadoService.LiberarAsync(claveApartado, cancellationToken));
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (ApartadoConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }
}
