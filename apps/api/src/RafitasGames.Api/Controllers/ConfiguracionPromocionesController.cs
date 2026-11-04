using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Configuracion.Dtos;
using RafitasGames.Application.Features.Configuracion.Interfaces;
using RafitasGames.Application.Features.Configuracion.Exceptions;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/configuracion/promociones")]
public sealed class ConfiguracionPromocionesController : ControllerBase
{
    private readonly IPromocionAdminService _promocionService;

    public ConfiguracionPromocionesController(
        IPromocionAdminService promocionService)
    {
        _promocionService = promocionService;
    }

    [HttpGet("tipos-consola")]
    public async Task<IActionResult> ObtenerTiposConsola(
        CancellationToken cancellationToken)
    {
        var resultado = await _promocionService
            .ObtenerTiposConsolaAsync(cancellationToken);

        return Ok(resultado);
    }

    [HttpPost]
    public async Task<IActionResult> Crear(
        [FromBody] GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _promocionService
                .CrearAsync(solicitud, cancellationToken);

            return Ok(resultado);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (ConfiguracionConflictoException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    [HttpPut("{clavePromocion:int}")]
    public async Task<IActionResult> Reemplazar(
        int clavePromocion,
        [FromBody] GuardarPromocionSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _promocionService
                .ReemplazarAsync(clavePromocion, solicitud, cancellationToken);

            return Ok(resultado);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { mensaje = ex.Message });
        }
        catch (ConfiguracionConflictoException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    [HttpPost("{clavePromocion:int}/terminar")]
    public async Task<IActionResult> Terminar(
        int clavePromocion,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _promocionService
                .TerminarAsync(clavePromocion, cancellationToken);

            return Ok(resultado);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { mensaje = ex.Message });
        }
        catch (ConfiguracionConflictoException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }
}