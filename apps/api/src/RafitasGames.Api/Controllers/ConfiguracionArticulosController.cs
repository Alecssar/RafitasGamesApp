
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
[Route("api/configuracion/articulos")]
public sealed class ConfiguracionArticulosController : ControllerBase
{
    private readonly ITipoArticuloAdminService _articuloService;

    public ConfiguracionArticulosController(
        ITipoArticuloAdminService articuloService)
    {
        _articuloService = articuloService;
    }

    [HttpPost]
    public async Task<IActionResult> Crear(
        [FromBody] GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _articuloService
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

    [HttpPut("{claveTipoArticulo:int}")]
    public async Task<IActionResult> Reemplazar(
        int claveTipoArticulo,
        [FromBody] GuardarTipoArticuloSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _articuloService
                .ReemplazarAsync(claveTipoArticulo, solicitud, cancellationToken);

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

    [HttpPost("{claveTipoArticulo:int}/terminar")]
    public async Task<IActionResult> Terminar(
        int claveTipoArticulo,
        CancellationToken cancellationToken)
    {
        try
        {
            var resultado = await _articuloService
                .TerminarAsync(claveTipoArticulo, cancellationToken);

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
    }
}
