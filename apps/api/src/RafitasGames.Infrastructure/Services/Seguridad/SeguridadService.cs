using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Seguridad.Dtos;
using RafitasGames.Application.Features.Seguridad.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Seguridad;

// Claves del Dueño y del Encargado (tabla Rol).
public sealed class SeguridadService : ISeguridadService
{
    public const string RolDueno = "Dueño";
    public const string RolEncargado = "Encargado";
    private const int LongitudMinima = 4;

    private readonly RafitasGamesDbContext _context;

    public SeguridadService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<EstadoClavesDto> ObtenerEstadoAsync(
        CancellationToken cancellationToken = default)
    {
        var roles = await _context.Roles
            .AsNoTracking()
            .Where(r => !r.Eliminado)
            .Select(r => new { r.Nombre, r.ContraseniaHash })
            .ToListAsync(cancellationToken);

        bool Configurada(string nombre) =>
            roles.Any(r => r.Nombre == nombre && !string.IsNullOrEmpty(r.ContraseniaHash));

        return new EstadoClavesDto(Configurada(RolDueno), Configurada(RolEncargado));
    }

    public async Task<EstadoClavesDto> ActualizarClavesAsync(
        ActualizarClavesSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        var nuevaDueno = solicitud.NuevaClaveDueno ?? string.Empty;
        var nuevaEncargado = solicitud.NuevaClaveEncargado ?? string.Empty;

        if (nuevaDueno.Length == 0 && nuevaEncargado.Length == 0)
        {
            throw new ArgumentException("Captura la clave que deseas actualizar.");
        }

        if (nuevaDueno.Length > 0 && nuevaDueno.Length < LongitudMinima)
        {
            throw new ArgumentException(
                $"La clave del Dueño debe tener al menos {LongitudMinima} caracteres.");
        }

        if (nuevaEncargado.Length > 0 && nuevaEncargado.Length < LongitudMinima)
        {
            throw new ArgumentException(
                $"La clave del Encargado debe tener al menos {LongitudMinima} caracteres.");
        }

        var dueno = await ObtenerRolAsync(RolDueno, cancellationToken);
        var duenoConfigurado = dueno is not null && !string.IsNullOrEmpty(dueno.ContraseniaHash);

        // Solo el Dueño cambia claves: si ya tiene clave, se pide la actual
        // para cualquier cambio (incluida la del Encargado).
        if (duenoConfigurado &&
            !ClaveHasher.Verificar(solicitud.ClaveActualDueno ?? string.Empty, dueno!.ContraseniaHash))
        {
            throw new UnauthorizedAccessException("La clave actual del Dueño no es correcta.");
        }

        if (!duenoConfigurado && nuevaDueno.Length == 0)
        {
            throw new ArgumentException(
                "Primero registra la clave del Dueño.");
        }

        var ahora = DateTime.UtcNow;

        if (nuevaDueno.Length > 0)
        {
            await GuardarClaveAsync(dueno, RolDueno, nuevaDueno, ahora, cancellationToken);
        }

        if (nuevaEncargado.Length > 0)
        {
            var encargado = await ObtenerRolAsync(RolEncargado, cancellationToken);
            await GuardarClaveAsync(encargado, RolEncargado, nuevaEncargado, ahora, cancellationToken);
        }

        await _context.SaveChangesAsync(cancellationToken);

        return await ObtenerEstadoAsync(cancellationToken);
    }

    public async Task<bool> VerificarAsync(
        VerificarClaveSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        var nombre = solicitud.Rol?.Trim() switch
        {
            "Dueño" or "Dueno" or "dueño" or "dueno" => RolDueno,
            "Encargado" or "encargado" => RolEncargado,
            _ => throw new ArgumentException("Rol inválido. Usa Dueño o Encargado.")
        };

        var rol = await ObtenerRolAsync(nombre, cancellationToken);

        return rol is not null &&
               ClaveHasher.Verificar(solicitud.Clave ?? string.Empty, rol.ContraseniaHash);
    }

    private Task<Rol?> ObtenerRolAsync(string nombre, CancellationToken cancellationToken)
    {
        return _context.Roles
            .FirstOrDefaultAsync(r => r.Nombre == nombre && !r.Eliminado, cancellationToken);
    }

    private async Task GuardarClaveAsync(
        Rol? rol,
        string nombre,
        string clave,
        DateTime ahora,
        CancellationToken cancellationToken)
    {
        if (rol is null)
        {
            rol = new Rol
            {
                Nombre = nombre,
                FechaRegistro = ahora,
                Eliminado = false
            };
            await _context.Roles.AddAsync(rol, cancellationToken);
        }

        rol.ContraseniaHash = ClaveHasher.Generar(clave);
    }
}
