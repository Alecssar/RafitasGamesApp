using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Configuracion.Dtos;
using RafitasGames.Application.Features.Configuracion.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/configuracion")]
public sealed class ConfiguracionController : ControllerBase
{
    private readonly IConfiguracionConsultaService _configuracionService;

    public ConfiguracionController(IConfiguracionConsultaService configuracionService)
    {
        _configuracionService = configuracionService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(ConfiguracionNegocioDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<ConfiguracionNegocioDto>> Obtener(
        CancellationToken cancellationToken)
    {
        var configuracion = await _configuracionService.ObtenerAsync(cancellationToken);
        return Ok(configuracion);
    }
}