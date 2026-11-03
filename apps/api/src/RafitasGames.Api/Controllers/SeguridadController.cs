using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Seguridad.Dtos;
using RafitasGames.Application.Features.Seguridad.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/seguridad")]
public sealed class SeguridadController : ControllerBase
{
    private readonly ISeguridadService _seguridadService;

    public SeguridadController(ISeguridadService seguridadService)
    {
        _seguridadService = seguridadService;
    }

    [HttpGet("claves")]
    [ProducesResponseType(typeof(EstadoClavesDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<EstadoClavesDto>> ObtenerEstado(
        CancellationToken cancellationToken)
    {
        return Ok(await _seguridadService.ObtenerEstadoAsync(cancellationToken));
    }

    [HttpPost("claves")]
    [ProducesResponseType(typeof(EstadoClavesDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<EstadoClavesDto>> ActualizarClaves(
        [FromBody] ActualizarClavesSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _seguridadService.ActualizarClavesAsync(solicitud, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status403Forbidden);
        }
    }

    // Para el login: indica si la clave del rol es correcta.
    [HttpPost("verificar")]
    [ProducesResponseType(typeof(bool), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<bool>> Verificar(
        [FromBody] VerificarClaveSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _seguridadService.VerificarAsync(solicitud, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
    }
}
