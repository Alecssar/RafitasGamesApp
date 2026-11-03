
using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/desveladas")]
public sealed class DesveladasController : ControllerBase
{
    private readonly IDesveladaConsultaService _consultaService;
    private readonly ICotizacionDesveladaService _cotizacionService;
    private readonly IRegistroDesveladaService _registroService;

    public DesveladasController(
        IDesveladaConsultaService consultaService,
        ICotizacionDesveladaService cotizacionService,
        IRegistroDesveladaService registroService)
    {
        _consultaService = consultaService;
        _cotizacionService = cotizacionService;
        _registroService = registroService;
    }

    [HttpGet]
    [ProducesResponseType(
        typeof(IReadOnlyList<DesveladaResumenDto>),
        StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<DesveladaResumenDto>>> ObtenerTodas(
        CancellationToken cancellationToken)
    {
        var desveladas = await _consultaService.ObtenerTodasAsync(cancellationToken);
        return Ok(desveladas);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(DesveladaDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<DesveladaDetalleDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var desvelada = await _consultaService.ObtenerPorIdAsync(id, cancellationToken);

        if (desvelada is null)
        {
            return NotFound();
        }

        return Ok(desvelada);
    }

    [HttpPost("cotizacion")]
    [ProducesResponseType(typeof(CotizarDesveladaRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CotizarDesveladaRespuestaDto>> Cotizar(
        [FromBody] CotizarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _cotizacionService.CotizarAsync(solicitud, cancellationToken);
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

    [HttpPost]
    [ProducesResponseType(typeof(RegistrarDesveladaRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<RegistrarDesveladaRespuestaDto>> Registrar(
        [FromBody] RegistrarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _registroService.RegistrarAsync(solicitud, cancellationToken);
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
