
using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Sesiones.Dtos;
using RafitasGames.Application.Features.Sesiones.Exceptions;
using RafitasGames.Application.Features.Sesiones.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/sesiones")]
public sealed class SesionesController : ControllerBase
{
    private readonly ICotizacionSesionService _cotizacionService;

    public SesionesController(
        ICotizacionSesionService cotizacionService)
    {
        _cotizacionService = cotizacionService;
    }

    [HttpPost("cotizacion")]
    [ProducesResponseType(
        typeof(CotizarSesionRespuestaDto),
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
    public async Task<ActionResult<CotizarSesionRespuestaDto>> Cotizar(
        [FromBody] CotizarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _cotizacionService
                .CotizarAsync(solicitud, cancellationToken);

            return Ok(resultado);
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
        catch (CotizacionConflictoException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }
}
