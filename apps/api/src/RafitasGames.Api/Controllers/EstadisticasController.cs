using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Estadisticas.Dtos;
using RafitasGames.Application.Features.Estadisticas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/estadisticas")]
public sealed class EstadisticasController : ControllerBase
{
    private readonly IEstadisticasService _estadisticasService;

    public EstadisticasController(IEstadisticasService estadisticasService)
    {
        _estadisticasService = estadisticasService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(EstadisticasDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<EstadisticasDto>> Obtener(
        [FromQuery] DateTime desde,
        [FromQuery] DateTime hasta,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _estadisticasService.ObtenerAsync(desde, hasta, cancellationToken);
            return Ok(resultado);
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: StatusCodes.Status400BadRequest);
        }
    }
}