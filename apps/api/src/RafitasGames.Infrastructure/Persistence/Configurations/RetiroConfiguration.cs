using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class RetiroConfiguration : IEntityTypeConfiguration<Retiro>
{
    public void Configure(EntityTypeBuilder<Retiro> builder)
    {
        builder.ToTable("Retiro");
        builder.HasKey(e => e.ClaveRetiro);

        builder.HasOne<Jornada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveJornada)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
