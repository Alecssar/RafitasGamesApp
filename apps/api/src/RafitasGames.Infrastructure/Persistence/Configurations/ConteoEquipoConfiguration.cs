using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class ConteoEquipoConfiguration : IEntityTypeConfiguration<ConteoEquipo>
{
    public void Configure(EntityTypeBuilder<ConteoEquipo> builder)
    {
        builder.ToTable("ConteoEquipo");
        builder.HasKey(e => e.ClaveConteoEquipo);

        builder.HasOne<Jornada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveJornada)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<TipoArticulo>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTipoArticulo)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
