using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Exceptions;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/caja/desveladas/{claveDesvelada:int}")]
public sealed class PagosDesveladaController : ControllerBase
{
    private readonly IPagoDesveladaService _pagoService;

    public PagosDesveladaController(IPagoDesveladaService pagoService)
    {
        _pagoService = pagoService;
    }

    [HttpGet("pago")]
    [ProducesResponseType(
        typeof(ResumenPagoDesveladaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status400BadRequest)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ResumenPagoDesveladaDto>> ObtenerResumen(
        int claveDesvelada,
        CancellationToken cancellationToken)
    {
        try
        {
            var resumen = await _pagoService
                .ObtenerResumenAsync(claveDesvelada, cancellationToken);

            return Ok(resumen);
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
    }

    [HttpPost("pagos")]
    [ProducesResponseType(
        typeof(PagoRegistradoDto),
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
    public async Task<ActionResult<PagoRegistradoDto>> RegistrarPago(
        int claveDesvelada,
        [FromBody] RegistrarPagoSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var pago = await _pagoService.RegistrarPagoAsync(
                claveDesvelada,
                solicitud,
                cancellationToken);

            return Ok(pago);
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
