using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Exceptions;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/caja")]
public sealed class CajaController : ControllerBase
{
    private readonly ICajaService _cajaService;

    public CajaController(ICajaService cajaService)
    {
        _cajaService = cajaService;
    }

    [HttpGet("resumen")]
    [ProducesResponseType(
        typeof(ResumenCajaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ResumenCajaDto>> ObtenerResumen(
        CancellationToken cancellationToken)
    {
        try
        {
            var resumen = await _cajaService
                .ObtenerResumenAsync(cancellationToken);

            return Ok(resumen);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }

    [HttpGet("retiros")]
    [ProducesResponseType(
        typeof(IReadOnlyList<RetiroDto>),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status409Conflict)]
    public async Task<ActionResult<IReadOnlyList<RetiroDto>>> ObtenerRetiros(
        CancellationToken cancellationToken)
    {
        try
        {
            var retiros = await _cajaService
                .ObtenerRetirosAsync(cancellationToken);

            return Ok(retiros);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }

    [HttpGet("movimientos")]
    [ProducesResponseType(
        typeof(IReadOnlyList<MovimientoCajaDto>),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status409Conflict)]
    public async Task<ActionResult<IReadOnlyList<MovimientoCajaDto>>> ObtenerMovimientos(
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _cajaService.ObtenerMovimientosAsync(cancellationToken));
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }

    [HttpPost("retiros")]
    [ProducesResponseType(
        typeof(RetiroDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status400BadRequest)]
    [ProducesResponseType(
        typeof(ProblemDetails),
        StatusCodes.Status409Conflict)]
    public async Task<ActionResult<RetiroDto>> RegistrarRetiro(
        [FromBody] RegistrarRetiroSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var retiro = await _cajaService
                .RegistrarRetiroAsync(solicitud, cancellationToken);

            return Ok(retiro);
        }
        catch (ArgumentException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status400BadRequest);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }
}
