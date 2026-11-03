using Microsoft.EntityFrameworkCore;
using Npgsql;
using RafitasGames.Application.Features.Desveladas.Dtos;
using RafitasGames.Application.Features.Desveladas.Exceptions;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Desveladas;

public sealed class RegistroDesveladaService : IRegistroDesveladaService
{
    // PENDIENTE: confirmar con el Documento Maestro los estados válidos de una desvelada.
    private const string EstadoInicial = "Pendiente";

    private readonly RafitasGamesDbContext _context;
    private readonly ICotizacionDesveladaService _cotizacionService;

    public RegistroDesveladaService(
        RafitasGamesDbContext context,
        ICotizacionDesveladaService cotizacionService)
    {
        _context = context;
        _cotizacionService = cotizacionService;
    }

    public async Task<RegistrarDesveladaRespuestaDto> RegistrarAsync(
        RegistrarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await RegistrarConTransaccionAsync(solicitud, cancellationToken);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.SerializationFailure ||
            ex.SqlState == PostgresErrorCodes.DeadlockDetected)
        {
            throw new DesveladaConflictoException(
                "Otra operación modificó los datos. Intenta nuevamente.");
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException pg &&
            (pg.SqlState == PostgresErrorCodes.SerializationFailure ||
             pg.SqlState == PostgresErrorCodes.DeadlockDetected))
        {
            throw new DesveladaConflictoException(
                "Conflicto de concurrencia al registrar la desvelada.");
        }
    }

    private async Task<RegistrarDesveladaRespuestaDto> RegistrarConTransaccionAsync(
        RegistrarDesveladaSolicitudDto solicitud,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        if (string.IsNullOrWhiteSpace(solicitud.NombreCliente))
            throw new ArgumentException("El nombre del cliente es obligatorio.");

        var telefono = solicitud.TelefonoCliente?.Trim() ?? string.Empty;
        if (telefono.Length != 10 || !telefono.All(char.IsDigit))
            throw new ArgumentException("El teléfono debe tener 10 dígitos.");

        await using var transaccion = await _context.Database
            .BeginTransactionAsync(
                System.Data.IsolationLevel.Serializable,
                cancellationToken);

        // Se recalcula todo con datos de PostgreSQL: el cliente nunca manda precios.
        var cotizacion = await _cotizacionService.CotizarAsync(
            new CotizarDesveladaSolicitudDto(
                solicitud.FechaHoraProgramada,
                solicitud.Consolas),
            cancellationToken);

        var desvelada = new Desvelada
        {
            NombreCliente = solicitud.NombreCliente.Trim(),
            TelefonoCliente = telefono,
            FechaHoraProgramada = cotizacion.FechaHoraProgramada,
            FechaHoraProgramadaOriginal = null,
            EstadoDesvelada = EstadoInicial,
            FechaRegistro = DateTime.UtcNow,
            Eliminado = false
        };

        _context.Desveladas.Add(desvelada);
        await _context.SaveChangesAsync(cancellationToken);

        var detalles = cotizacion.Consolas.Select(l => new DetalleDesvelada
        {
            ClaveDesvelada = desvelada.ClaveDesvelada,
            ClaveConsola = l.ClaveConsola,
            ClaveTarifa = l.ClaveTarifa,
            CantidadPersonas = l.CantidadPersonas,
            PrecioPorPersonaAplicado = l.PrecioPorPersona,
            Eliminado = false
        });

        _context.DetallesDesvelada.AddRange(detalles);
        await _context.SaveChangesAsync(cancellationToken);

        await transaccion.CommitAsync(cancellationToken);

        return new RegistrarDesveladaRespuestaDto(
            desvelada.ClaveDesvelada,
            desvelada.EstadoDesvelada,
            desvelada.FechaHoraProgramada,
            cotizacion.Consolas.Count,
            cotizacion.TotalPersonas,
            cotizacion.Total,
            cotizacion.AnticipoMinimo,
            0m,
            cotizacion.Total);
    }
}