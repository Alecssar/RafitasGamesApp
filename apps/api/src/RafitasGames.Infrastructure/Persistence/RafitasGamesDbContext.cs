//RafitasGamesDbContext.cs
using Microsoft.EntityFrameworkCore;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence;

public class RafitasGamesDbContext : DbContext
{
    public RafitasGamesDbContext(DbContextOptions<RafitasGamesDbContext> options)
        : base(options)
    {
    }

    public DbSet<Rol> Roles => Set<Rol>();
    public DbSet<TipoConsola> TiposConsola => Set<TipoConsola>();
    public DbSet<EstadoConsola> EstadosConsola => Set<EstadoConsola>();
    public DbSet<Consola> Consolas => Set<Consola>();
    public DbSet<TipoServicio> TiposServicio => Set<TipoServicio>();
    public DbSet<Tarifa> Tarifas => Set<Tarifa>();
    public DbSet<Promocion> Promociones => Set<Promocion>();
    public DbSet<PrecioControlExtra> PreciosControlExtra => Set<PrecioControlExtra>();
    public DbSet<SesionJuego> SesionesJuego => Set<SesionJuego>();
    public DbSet<EstadoApartado> EstadosApartado => Set<EstadoApartado>();
    public DbSet<Apartado> Apartados => Set<Apartado>();
    public DbSet<Desvelada> Desveladas => Set<Desvelada>();
    public DbSet<DetalleDesvelada> DetallesDesvelada => Set<DetalleDesvelada>();
    public DbSet<Pago> Pagos => Set<Pago>();
    public DbSet<Jornada> Jornadas => Set<Jornada>();
    public DbSet<Retiro> Retiros => Set<Retiro>();
    public DbSet<Corte> Cortes => Set<Corte>();
    public DbSet<TipoArticulo> TiposArticulo => Set<TipoArticulo>();
    public DbSet<ConteoEquipo> ConteosEquipo => Set<ConteoEquipo>();
    public DbSet<ConfiguracionSistema> ConfiguracionesSistema => Set<ConfiguracionSistema>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RafitasGamesDbContext).Assembly);
    }
}
