using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class TarifaConfiguration : IEntityTypeConfiguration<Tarifa>
{
    public void Configure(EntityTypeBuilder<Tarifa> builder)
    {
        builder.ToTable("Tarifa");
        builder.HasKey(e => e.ClaveTarifa);

        builder.HasOne<TipoConsola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTipoConsola)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<TipoServicio>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTipoServicio)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
