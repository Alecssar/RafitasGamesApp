using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/desveladas/{claveDesvelada:int}/confirmar")]
public sealed class DesveladaConfirmacionController : ControllerBase
{
    private readonly IConfirmacionDesveladaService _confirmacionService;

    public DesveladaConfirmacionController(IConfirmacionDesveladaService confirmacionService)
    {
        _confirmacionService = confirmacionService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(ConfirmarDesveladaRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConfirmarDesveladaRespuestaDto>> Confirmar(
        int claveDesvelada,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _confirmacionService.ConfirmarAsync(
                claveDesvelada,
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
