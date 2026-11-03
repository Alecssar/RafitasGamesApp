using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Tarifas.Dtos;
using RafitasGames.Application.Features.Tarifas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/tarifas")]
public sealed class TarifasController : ControllerBase
{
    private readonly ITarifaService _tarifaService;

    public TarifasController(ITarifaService tarifaService)
    {
        _tarifaService = tarifaService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ConfiguracionTarifasDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ConfiguracionTarifasDto>> ObtenerVigentes(
        CancellationToken cancellationToken)
    {
        return Ok(await _tarifaService.ObtenerVigentesAsync(cancellationToken));
    }

    [HttpPost]
    [ProducesResponseType(typeof(ConfiguracionTarifasDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ConfiguracionTarifasDto>> Actualizar(
        [FromBody] ActualizarTarifasSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _tarifaService.ActualizarAsync(solicitud, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status404NotFound);
        }
    }
}
