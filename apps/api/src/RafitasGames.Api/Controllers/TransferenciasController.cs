using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Transferencias.Dtos;
using RafitasGames.Application.Features.Transferencias.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/transferencias")]
public sealed class TransferenciasController : ControllerBase
{
    private readonly ITransferenciaService _transferenciaService;

    public TransferenciasController(ITransferenciaService transferenciaService)
    {
        _transferenciaService = transferenciaService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<TransferenciaDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<TransferenciaDto>>> ObtenerTodas(
        CancellationToken cancellationToken)
    {
        return Ok(await _transferenciaService.ObtenerTodasAsync(cancellationToken));
    }

    [HttpPost("{clavePago:int}/verificar")]
    [ProducesResponseType(typeof(TransferenciaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TransferenciaDto>> Verificar(
        int clavePago,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _transferenciaService.VerificarAsync(clavePago, cancellationToken));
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

    [HttpPost("{clavePago:int}/rechazar")]
    [ProducesResponseType(typeof(TransferenciaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<TransferenciaDto>> Rechazar(
    int clavePago,
    CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _transferenciaService.RechazarAsync(
                clavePago,
                cancellationToken));
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status404NotFound);
        }
        catch (InvalidOperationException ex)
        {
            return Problem(
                detail: ex.Message,
                statusCode: StatusCodes.Status409Conflict);
        }
    }
}
