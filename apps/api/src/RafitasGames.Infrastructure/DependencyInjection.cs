//DependencyInjection
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Infrastructure.Services.Consolas;
using RafitasGames.Application.Features.Sesiones.Interfaces;
using RafitasGames.Infrastructure.Services.Sesiones;
using RafitasGames.Application.Features.Desveladas.Interfaces;
using RafitasGames.Infrastructure.Services.Desveladas;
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
        services.AddScoped<IConsolaConsultaService, ConsolasConsultaService>();
        services.AddScoped<ICotizacionSesionService, CotizacionSesionService>();
        services.AddScoped<IConsultaOpcionesSesionService, ConsultaOpcionesSesionService>();
        services.AddScoped<IRegistroSesionService, RegistroSesionService>();
        services.AddScoped<IDesveladaConsultaService, DesveladaConsultaService>();

        services.AddScoped<IConsultaSesionService, ConsultaSesionService>();
        services.AddScoped<IPausaReanudacionSesionService, PausaReanudacionSesionService>();
        services.AddScoped<IFinalizacionSesionService, FinalizacionSesionService>();
        services.AddScoped<IMonitoreoSesionService, MonitoreoSesionService>();
        services.AddScoped<IDesveladaConsultaService, DesveladaConsultaService>();
        services.AddScoped<ICotizacionDesveladaService, CotizacionDesveladaService>();
        services.AddScoped<IRegistroDesveladaService, RegistroDesveladaService>();
        services.AddScoped<IPagoDesveladaService, PagoDesveladaService>();
        return services;
    }
}
