//DependencyInjection
using Microsoft.Extensions.DependencyInjection;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Infrastructure.Services.Consolas;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Services.Sesiones;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Infrastructure.Services.Desveladas;
using RafitasGames.Application.Features.Jornadas.Interfaces;
using RafitasGames.Infrastructure.Services.Jornadas;
using RafitasGames.Application.Features.Caja.Interfaces;
using RafitasGames.Infrastructure.Services.Caja;
using RafitasGames.Application.Features.Apartados.Interfaces;
using RafitasGames.Infrastructure.Services.Apartados;
using RafitasGames.Application.Features.Transferencias.Interfaces;
using RafitasGames.Infrastructure.Services.Transferencias;
using RafitasGames.Application.Features.Tarifas.Interfaces;
using RafitasGames.Infrastructure.Services.Tarifas;
using RafitasGames.Application.Features.Seguridad.Interfaces;
using RafitasGames.Infrastructure.Services.Seguridad;
using RafitasGames.Application.Features.Estadisticas.Interfaces;
using RafitasGames.Application.Features.Configuracion.Interfaces;
using RafitasGames.Infrastructure.Services.Estadisticas;
using RafitasGames.Infrastructure.Services.Configuracion;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
namespace RafitasGames.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration
            .GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "No se configuró DefaultConnection.");

        services.AddDbContext<RafitasGamesDbContext>(options =>
            options.UseNpgsql(connectionString));

        // Consolas
        services.AddScoped<IConsolaConsultaService, ConsolasConsultaService>();

        // Sesiones
        services.AddScoped<ICotizacionSesionService, CotizacionSesionService>();
        services.AddScoped<IConsultaOpcionesSesionService, ConsultaOpcionesSesionService>();
        services.AddScoped<IRegistroSesionService, RegistroSesionService>();
        services.AddScoped<IConsultaSesionService, ConsultaSesionService>();
        services.AddScoped<IPausaReanudacionSesionService, PausaReanudacionSesionService>();
        services.AddScoped<IFinalizacionSesionService, FinalizacionSesionService>();
        services.AddScoped<IMonitoreoSesionService, MonitoreoSesionService>();
        services.AddScoped<IControlesSesionService, ControlesSesionService>();
        services.AddScoped<ICambioConsolaSesionService, CambioConsolaSesionService>();

        // Desveladas
        services.AddScoped<IDesveladaConsultaService, DesveladaConsultaService>();
        services.AddScoped<IRegistroDesveladaService, RegistroDesveladaService>();
        services.AddScoped<ICotizacionDesveladaService, CotizacionDesveladaService>();

        services.AddScoped<
            RafitasGames.Application.Features.Desveladas.Interfaces.IPagoDesveladaService,
            RafitasGames.Infrastructure.Services.Desveladas.PagoDesveladaService>();

        services.AddScoped<
            RafitasGames.Application.Features.Desveladas.Interfaces.IConfirmacionDesveladaService,
            RafitasGames.Infrastructure.Services.Desveladas.ConfirmacionDesveladaService>();

        // Jornadas
        services.AddScoped<IJornadaService, JornadaService>();

        // Caja
        services.AddScoped<ICajaService, CajaService>();
        services.AddScoped<ICorteService, CorteService>();
        services.AddScoped<IApartadoService, ApartadoService>();
        services.AddScoped<ITransferenciaService, TransferenciaService>();
        services.AddScoped<ITarifaService, TarifaService>();
        services.AddScoped<ISeguridadService, SeguridadService>();

        //estadistica
        services.AddScoped<IEstadisticasService, EstadisticasService>();
        services.AddScoped<IConfiguracionConsultaService, ConfiguracionConsultaService>();


        return services;
    }
}
