using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class CorteConfiguration : IEntityTypeConfiguration<Corte>
{
    public void Configure(EntityTypeBuilder<Corte> builder)
    {
        builder.ToTable("Corte");
        builder.HasKey(e => e.ClaveCorte);

        builder.HasOne<Jornada>()
            .WithOne()
            .HasForeignKey<Corte>(e => e.ClaveJornada)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
