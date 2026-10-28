using Microsoft.AspNetCore.Mvc;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Interfaces;

namespace RafitasGames.Api.Controllers;

[ApiController]
[Route("api/desveladas")]
public sealed class DesveladasController : ControllerBase
{
    private readonly IDesveladaConsultaService _desveladaService;

    public DesveladasController(IDesveladaConsultaService desveladaService)
    {
        _desveladaService = desveladaService;
    }

    [HttpGet]
    [ProducesResponseType(
        typeof(IReadOnlyList<DesveladaResumenDto>),
        StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<DesveladaResumenDto>>> ObtenerTodas(
        CancellationToken cancellationToken)
    {
        var desveladas = await _desveladaService
            .ObtenerTodasAsync(cancellationToken);

        return Ok(desveladas);
    }

    [HttpGet("{id:int}")]
    [ProducesResponseType(
        typeof(DesveladaDetalleDto),
        StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<DesveladaDetalleDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var desvelada = await _desveladaService
            .ObtenerPorIdAsync(id, cancellationToken);

        if (desvelada is null)
        {
            return NotFound();
        }

        return Ok(desvelada);
    }
}