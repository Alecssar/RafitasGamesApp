using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/desveladas/{claveDesvelada:int}/pagos")]
public sealed class DesveladaPagosController : ControllerBase
{
    private readonly IPagoDesveladaService _pagoService;

    public DesveladaPagosController(IPagoDesveladaService pagoService)
    {
        _pagoService = pagoService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(RegistrarPagoDesveladaRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<RegistrarPagoDesveladaRespuestaDto>> Registrar(
        int claveDesvelada,
        [FromBody] RegistrarPagoDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _pagoService.RegistrarPagoAsync(
                claveDesvelada,
                solicitud,
                cancellationToken);

            return Ok(resultado);
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
        catch (DesveladaConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status409Conflict);
        }
    }
}