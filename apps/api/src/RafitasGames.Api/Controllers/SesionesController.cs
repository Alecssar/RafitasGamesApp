//SesionesController.cs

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
    private readonly IConsultaOpcionesSesionService _opcionesService;
    private readonly IRegistroSesionService _registroService;
    public SesionesController(
        ICotizacionSesionService cotizacionService,
         IConsultaOpcionesSesionService opcionesService,
         IRegistroSesionService registroService)
    {
        _cotizacionService = cotizacionService;
        _opcionesService = opcionesService;
        _registroService = registroService;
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

    [HttpGet("opciones/{claveConsola:int}")]
    [ProducesResponseType(
        typeof(IReadOnlyList<OpcionSesionDto>),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<IReadOnlyList<OpcionSesionDto>>>
        ObtenerOpciones(
            int claveConsola,
            CancellationToken cancellationToken)
    {
        try
        {
            var opciones = await _opcionesService
                .ObtenerOpcionesAsync(claveConsola, cancellationToken);

            return Ok(opciones);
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

    [HttpPost]
    [ProducesResponseType(
        typeof(RegistrarSesionRespuestaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<RegistrarSesionRespuestaDto>> Registrar(
        [FromBody] RegistrarSesionSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _registroService.RegistrarAsync(
                solicitud,
                cancellationToken);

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
