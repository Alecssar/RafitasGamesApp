using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using RafitasGames.Application.Features.Apartados.Dtos;
using RafitasGames.Application.Features.Apartados.Exceptions;
using RafitasGames.Application.Features.Apartados.Interfaces;
using RafitasGames.Domain.Entities;
using RafitasGames.Infrastructure.Persistence;

namespace RafitasGames.Infrastructure.Services.Apartados;

// Apartados: registro de reservas del mismo día.
// No cambia el estado de la consola (se decidió con el equipo):
// cuando el cliente llega, el encargado inicia la sesión de forma normal.
public sealed class ApartadoService : IApartadoService
{
    public const string EstadoVigente = "Vigente";
    public const string EstadoAtendido = "Atendido";
    public const string EstadoLiberado = "Liberado";
    public const int ToleranciaMinutos = 10;

    // Separación mínima entre dos apartados vigentes de la misma consola.
    private const int SeparacionMinimaMinutos = 60;

    private readonly RafitasGamesDbContext _context;

    public ApartadoService(RafitasGamesDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<ApartadoDto>> ObtenerTodosAsync(
        CancellationToken cancellationToken = default)
    {
        await LiberarVencidosAsync(cancellationToken);

        // Solo los apartados del día de la jornada abierta; sin caja abierta, ninguno.
        var jornada = await JornadaActual.ObtenerAbiertaAsync(_context, cancellationToken);
        if (jornada is null)
            return Array.Empty<ApartadoDto>();
        var desde = JornadaActual.InicioDelDiaUtc(jornada);

        return await ConsultarAsync(a => a.FechaHoraReservada >= desde, cancellationToken);
    }

    public async Task<ApartadoDto?> ObtenerPorIdAsync(
        int claveApartado,
        CancellationToken cancellationToken = default)
    {
        await LiberarVencidosAsync(cancellationToken);
        var lista = await ConsultarAsync(
            a => a.ClaveApartado == claveApartado,
            cancellationToken);

        return lista.FirstOrDefault();
    }

    public async Task<ApartadoDto> CrearAsync(
        CrearApartadoSolicitudDto solicitud,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitud);

        if (await JornadaActual.ObtenerAbiertaAsync(_context, cancellationToken) is null)
            throw new ApartadoConflictoException(JornadaActual.MensajeSinJornada);

        // 1. Validar los datos que envía la app.
        var nombre = solicitud.NombreCliente?.Trim() ?? string.Empty;
        var telefono = solicitud.TelefonoCliente?.Trim() ?? string.Empty;

        if (nombre.Length == 0)
        {
            throw new ArgumentException("El nombre del cliente es obligatorio.");
        }

        if (telefono.Count(char.IsDigit) < 8)
        {
            throw new ArgumentException("Captura un teléfono de contacto válido.");
        }

        var fechaHora = solicitud.FechaHoraReservada.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(solicitud.FechaHoraReservada, DateTimeKind.Utc)
            : solicitud.FechaHoraReservada.ToUniversalTime();

        var ahora = DateTime.UtcNow;

        if (fechaHora < ahora.AddMinutes(-ToleranciaMinutos))
        {
            throw new ArgumentException("La hora del apartado ya pasó.");
        }

        // Apartado normal: mismo día (dentro de las próximas 24 horas).
        if (fechaHora > ahora.AddHours(24))
        {
            throw new ArgumentException("El apartado debe ser para el mismo día.");
        }

        // 2. La consola debe existir y estar disponible.
        var consola = await _context.Consolas
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.ClaveConsola == solicitud.ClaveConsola && !c.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Consola no encontrada.");

        var estadoConsola = await _context.EstadosConsola
            .AsNoTracking()
            .Where(e => e.ClaveEstadoConsola == consola.ClaveEstadoConsola)
            .Select(e => e.Nombre)
            .FirstOrDefaultAsync(cancellationToken);

        if (estadoConsola != "Disponible")
        {
            throw new ApartadoConflictoException("La consola no está disponible.");
        }

        // 3. No empalmar con otro apartado vigente de la misma consola.
        var claveVigente = await ObtenerOCrearEstadoAsync(EstadoVigente, cancellationToken);

        var desde = fechaHora.AddMinutes(-SeparacionMinimaMinutos);
        var hasta = fechaHora.AddMinutes(SeparacionMinimaMinutos);

        var empalme = await _context.Apartados
            .AnyAsync(
                a => a.ClaveConsola == consola.ClaveConsola &&
                     !a.Eliminado &&
                     a.ClaveEstadoApartado == claveVigente &&
                     a.FechaHoraReservada > desde &&
                     a.FechaHoraReservada < hasta,
                cancellationToken);

        if (empalme)
        {
            throw new ApartadoConflictoException(
                "Esa consola ya tiene un apartado vigente cerca de esa hora.");
        }

        // 4. Guardar.
        var apartado = new Apartado
        {
            ClaveConsola = consola.ClaveConsola,
            ClaveEstadoApartado = claveVigente,
            NombreCliente = nombre,
            TelefonoCliente = telefono,
            FechaHoraReservada = fechaHora,
            FechaRegistro = ahora,
            Eliminado = false
        };

        _context.Apartados.Add(apartado);
        await _context.SaveChangesAsync(cancellationToken);

        return (await ObtenerPorIdAsync(apartado.ClaveApartado, cancellationToken))!;
    }

    public Task<ApartadoDto> AtenderAsync(
        int claveApartado,
        CancellationToken cancellationToken = default)
    {
        return CambiarEstadoAsync(claveApartado, EstadoAtendido, cancellationToken);
    }

    public Task<ApartadoDto> LiberarAsync(
        int claveApartado,
        CancellationToken cancellationToken = default)
    {
        return CambiarEstadoAsync(claveApartado, EstadoLiberado, cancellationToken);
    }

    // Solo un apartado "Vigente" puede atenderse o liberarse.
    private async Task<ApartadoDto> CambiarEstadoAsync(
        int claveApartado,
        string nuevoEstado,
        CancellationToken cancellationToken)
    {
        var apartado = await _context.Apartados
            .FirstOrDefaultAsync(
                a => a.ClaveApartado == claveApartado && !a.Eliminado,
                cancellationToken)
            ?? throw new KeyNotFoundException("Apartado no encontrado.");

        var claveVigente = await ObtenerOCrearEstadoAsync(EstadoVigente, cancellationToken);

        if (apartado.ClaveEstadoApartado != claveVigente)
        {
            throw new ApartadoConflictoException("Este apartado ya no está vigente.");
        }

        apartado.ClaveEstadoApartado =
            await ObtenerOCrearEstadoAsync(nuevoEstado, cancellationToken);

        await _context.SaveChangesAsync(cancellationToken);

        return (await ObtenerPorIdAsync(apartado.ClaveApartado, cancellationToken))!;
    }

    // ---------- Auxiliares ----------

    // Si el cliente no llegó dentro de la tolerancia (10 min), el apartado se
    // libera solo para que la consola no quede bloqueada.
    private async Task LiberarVencidosAsync(CancellationToken cancellationToken)
    {
        var limite = DateTime.UtcNow.AddMinutes(-ToleranciaMinutos);
        var claveVigente = await ObtenerOCrearEstadoAsync(EstadoVigente, cancellationToken);

        var vencidos = await _context.Apartados
            .Where(a => !a.Eliminado &&
                        a.ClaveEstadoApartado == claveVigente &&
                        a.FechaHoraReservada < limite)
            .ToListAsync(cancellationToken);
        if (vencidos.Count == 0)
            return;

        var claveLiberado = await ObtenerOCrearEstadoAsync(EstadoLiberado, cancellationToken);
        foreach (var apartado in vencidos)
            apartado.ClaveEstadoApartado = claveLiberado;

        await _context.SaveChangesAsync(cancellationToken);
    }

    // Consulta los apartados con su consola, tipo y estado.
    private async Task<IReadOnlyList<ApartadoDto>> ConsultarAsync(
        Expression<Func<Apartado, bool>>? filtro,
        CancellationToken cancellationToken)
    {
        var apartados = _context.Apartados
            .AsNoTracking()
            .Where(a => !a.Eliminado);

        if (filtro is not null)
        {
            apartados = apartados.Where(filtro);
        }

        var filas = await (
            from a in apartados
            join c in _context.Consolas on a.ClaveConsola equals c.ClaveConsola
            join t in _context.TiposConsola on c.ClaveTipoConsola equals t.ClaveTipoConsola
            join e in _context.EstadosApartado on a.ClaveEstadoApartado equals e.ClaveEstadoApartado
            orderby a.FechaHoraReservada descending
            select new
            {
                a.ClaveApartado,
                a.ClaveConsola,
                c.NumeroConsola,
                TipoConsola = t.Nombre,
                a.NombreCliente,
                a.TelefonoCliente,
                a.FechaHoraReservada,
                Estado = e.Nombre
            })
            .ToListAsync(cancellationToken);

        return filas
            .Select(f => new ApartadoDto(
                f.ClaveApartado,
                $"AP-{f.ClaveApartado:D3}",
                f.ClaveConsola,
                f.NumeroConsola,
                f.TipoConsola,
                f.NombreCliente,
                f.TelefonoCliente,
                f.FechaHoraReservada,
                f.Estado,
                ToleranciaMinutos))
            .ToList();
    }

    // Los estados de apartado no vienen en los datos iniciales;
    // si faltan se crean la primera vez que se necesitan.
    private async Task<int> ObtenerOCrearEstadoAsync(
        string nombre,
        CancellationToken cancellationToken)
    {
        var clave = await _context.EstadosApartado
            .Where(e => e.Nombre == nombre && !e.Eliminado)
            .Select(e => (int?)e.ClaveEstadoApartado)
            .FirstOrDefaultAsync(cancellationToken);

        if (clave is not null)
        {
            return clave.Value;
        }

        var estado = new EstadoApartado
        {
            Nombre = nombre,
            FechaRegistro = DateTime.UtcNow,
            Eliminado = false
        };

        _context.EstadosApartado.Add(estado);
        await _context.SaveChangesAsync(cancellationToken);

        return estado.ClaveEstadoApartado;
    }
}
