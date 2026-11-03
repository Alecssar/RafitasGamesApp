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
    private readonly IConsultaSesionService _consultaSesionService;
    private readonly IPausaReanudacionSesionService _pausaReanudacionSesionService;
    private readonly IFinalizacionSesionService _finalizacionSesionService;
    private readonly IMonitoreoSesionService _monitoreoSesionService;
    private readonly IControlesSesionService _controlesSesionService;
    private readonly ICambioConsolaSesionService _cambioConsolaService;
    public SesionesController(
        ICotizacionSesionService cotizacionService,
        IConsultaOpcionesSesionService opcionesService,
        IRegistroSesionService registroService,
        IConsultaSesionService consultasSesionService,
        IPausaReanudacionSesionService pausaReanudacionSesionService,
        IFinalizacionSesionService finalizacionSesionService,
        IMonitoreoSesionService monitoreoSesionService,
        IControlesSesionService controlesSesionService,
        ICambioConsolaSesionService cambioConsolaService)
    {
        _cotizacionService = cotizacionService;
        _opcionesService = opcionesService;
        _registroService = registroService;
        _consultaSesionService = consultasSesionService;
        _pausaReanudacionSesionService = pausaReanudacionSesionService;
        _finalizacionSesionService = finalizacionSesionService;
        _monitoreoSesionService = monitoreoSesionService;
        _controlesSesionService = controlesSesionService;
        _cambioConsolaService = cambioConsolaService;
    }
    // La lista es informativa. La operación POST repite todas las validaciones en PostgreSQL.
    [HttpGet("{claveSesionJuego:int}/cambio-consola/opciones")]
    [ProducesResponseType(typeof(OpcionesCambioConsolaRespuestaDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<OpcionesCambioConsolaRespuestaDto>> OpcionesCambioConsola(
        int claveSesionJuego, CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _cambioConsolaService.ConsultarOpcionesAsync(
                claveSesionJuego, cancellationToken));
        }
        catch (ArgumentException ex) { return Problem(detail: ex.Message, statusCode: 400); }
        catch (KeyNotFoundException ex) { return Problem(detail: ex.Message, statusCode: 404); }
        catch (CotizacionConflictoException ex) { return Problem(detail: ex.Message, statusCode: 409); }
    }

    [HttpPost("{claveSesionJuego:int}/cambiar-consola")]
    [ProducesResponseType(typeof(ConsultarSesionRespuestaDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>> CambiarConsola(
        int claveSesionJuego, [FromBody] CambiarConsolaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _cambioConsolaService.CambiarAsync(
                claveSesionJuego, solicitud, cancellationToken));
        }
        catch (ArgumentException ex) { return Problem(detail: ex.Message, statusCode: 400); }
        catch (KeyNotFoundException ex) { return Problem(detail: ex.Message, statusCode: 404); }
        catch (CotizacionConflictoException ex) { return Problem(detail: ex.Message, statusCode: 409); }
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
    [HttpGet("{claveSesionJuego:int}")]
    [ProducesResponseType(
        typeof(ConsultarSesionRespuestaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>>
        ObtenerSesion(
            int claveSesionJuego,
            CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _consultaSesionService
                .ObtenerPorClaveAsync(
                    claveSesionJuego,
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
    }
    [HttpPost("{claveSesionJuego:int}/pausar")]
    [ProducesResponseType(typeof(ConsultarSesionRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>> PausarSesion(
        int claveSesionJuego,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _pausaReanudacionSesionService.PausarAsync(
                claveSesionJuego, cancellationToken);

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
    [HttpPost("{claveSesionJuego:int}/reanudar")]
    [ProducesResponseType(typeof(ConsultarSesionRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>> ReanudarSesion(
        int claveSesionJuego,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _pausaReanudacionSesionService.ReanudarAsync(
                claveSesionJuego, cancellationToken);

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
    [HttpGet("{claveSesionJuego:int}/controles/cotizacion")]
    [ProducesResponseType(typeof(CotizarControlesRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CotizarControlesRespuestaDto>> CotizarControles(
        int claveSesionJuego, [FromQuery] int cantidadAgregar,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _controlesSesionService.CotizarAdicionAsync(
                claveSesionJuego, cantidadAgregar, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: 400);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: 404);
        }
        catch (CotizacionConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: 409);
        }
    }

    [HttpPost("{claveSesionJuego:int}/controles")]
    [ProducesResponseType(typeof(ConsultarSesionRespuestaDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>> AgregarControles(
        int claveSesionJuego, [FromBody] AgregarControlesSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _controlesSesionService.AgregarAsync(
                claveSesionJuego, solicitud, cancellationToken));
        }
        catch (ArgumentException ex)
        {
            return Problem(detail: ex.Message, statusCode: 400);
        }
        catch (KeyNotFoundException ex)
        {
            return Problem(detail: ex.Message, statusCode: 404);
        }
        catch (CotizacionConflictoException ex)
        {
            return Problem(detail: ex.Message, statusCode: 409);
        }
    }

    [HttpPost("{claveSesionJuego:int}/finalizar")]
    [ProducesResponseType(
        typeof(ConsultarSesionRespuestaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>> FinalizarSesion(
    int claveSesionJuego,
    [FromBody] FinalizarSesionSolicitudDto solicitud,
    CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _finalizacionSesionService
            .FinalizarAsync(claveSesionJuego, solicitud, cancellationToken);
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
    [HttpGet("{claveSesionJuego:int}/cierre")]
public async Task<ActionResult<CotizarCierreSesionRespuestaDto>> CotizarCierre(
    int claveSesionJuego,
    CancellationToken cancellationToken)
{
    try
    {
        var resultado = await _finalizacionSesionService
            .CotizarCierreAsync(claveSesionJuego, cancellationToken);

        return Ok(resultado);
    }
    catch (ArgumentException ex)
    {
        return Problem(detail: ex.Message, statusCode: 400);
    }
    catch (KeyNotFoundException ex)
    {
        return Problem(detail: ex.Message, statusCode: 404);
    }
    catch (CotizacionConflictoException ex)
    {
        return Problem(detail: ex.Message, statusCode: 409);
    }
}
    [HttpGet("{claveSesionJuego:int}/monitoreo")]
    [ProducesResponseType(
        typeof(MonitoreoSesionRespuestaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<MonitoreoSesionRespuestaDto>>
        ObtenerMonitoreo(
            int claveSesionJuego,
            CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _monitoreoSesionService
                .ObtenerAsync(claveSesionJuego, cancellationToken);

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
    [HttpGet("activa/consola/{claveConsola:int}")]
    [ProducesResponseType(
        typeof(ConsultarSesionRespuestaDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<ConsultarSesionRespuestaDto>>
        ObtenerSesionActivaPorConsola(
            int claveConsola,
            CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _consultaSesionService
                .ObtenerActivaPorConsolaAsync(
                    claveConsola,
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