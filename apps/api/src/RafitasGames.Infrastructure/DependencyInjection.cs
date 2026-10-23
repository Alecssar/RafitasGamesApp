using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using RafitasGames.Infrastructure.Persistence;
using RafitasGames.Application.Features.Consolas.Interfaces;
using RafitasGames.Infrastructure.Services.Consolas;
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
        return services;
    }
}
