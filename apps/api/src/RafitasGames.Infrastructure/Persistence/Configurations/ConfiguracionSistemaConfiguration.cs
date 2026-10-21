using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class ConfiguracionSistemaConfiguration : IEntityTypeConfiguration<ConfiguracionSistema>
{
    public void Configure(EntityTypeBuilder<ConfiguracionSistema> builder)
    {
        builder.ToTable("ConfiguracionSistema");
        builder.HasKey(e => e.ClaveConfiguracion);
        builder.Property(e => e.ClaveConfiguracion).ValueGeneratedNever();
    }
}
