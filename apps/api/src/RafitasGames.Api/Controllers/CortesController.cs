using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Caja.Dtos;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Application.Features.Jornadas.Exceptions;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/caja/cortes")]
public sealed class CortesController : ControllerBase
{
    private readonly ICorteService _corteService;

    public CortesController(ICorteService corteService)
    {
        _corteService = corteService;
    }

    // Plantilla Precorte.
    [HttpPost("precorte")]
    [ProducesResponseType(typeof(CorteDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CorteDetalleDto>> GenerarPrecorte(
        [FromBody] GenerarPrecorteSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var corte = await _corteService
                .GenerarPrecorteAsync(solicitud, cancellationToken);

            return Ok(corte);
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }

    // Plantilla Revisión precorte.
    [HttpGet("pendiente")]
    [ProducesResponseType(typeof(CorteDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CorteDetalleDto>> ObtenerPendiente(
        CancellationToken cancellationToken)
    {
        try
        {
            var corte = await _corteService
                .ObtenerPrecortePendienteAsync(cancellationToken);

            return Ok(corte);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }

    // Plantilla Cierre oficial.
    [HttpPost("{claveCorte:int}/cierre")]
    [ProducesResponseType(typeof(CorteDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CorteDetalleDto>> ConfirmarCierre(
        int claveCorte,
        CancellationToken cancellationToken)
    {
        try
        {
            var corte = await _corteService
                .ConfirmarCierreAsync(claveCorte, cancellationToken);

            return Ok(corte);
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (JornadaConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }

    // Plantilla Historial de cortes.
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CorteResumenDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<CorteResumenDto>>> ObtenerHistorial(
        CancellationToken cancellationToken)
    {
        var cortes = await _corteService
            .ObtenerHistorialAsync(cancellationToken);

        return Ok(cortes);
    }

    // Plantilla Detalle de corte.
    [HttpGet("{claveCorte:int}")]
    [ProducesResponseType(typeof(CorteDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CorteDetalleDto>> ObtenerPorId(
        int claveCorte,
        CancellationToken cancellationToken)
    {
        var corte = await _corteService
            .ObtenerPorIdAsync(claveCorte, cancellationToken);

        if (corte is null)
        {
            return Problem(
                detail: "Corte no encontrado.",
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(corte);
    }
}
