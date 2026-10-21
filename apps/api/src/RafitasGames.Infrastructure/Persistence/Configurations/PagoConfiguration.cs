using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class PagoConfiguration : IEntityTypeConfiguration<Pago>
{
    public void Configure(EntityTypeBuilder<Pago> builder)
    {
        builder.ToTable("Pago");
        builder.HasKey(e => e.ClavePago);

        builder.HasOne<SesionJuego>()
            .WithMany()
            .HasForeignKey(e => e.ClaveSesionJuego)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Desvelada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveDesvelada)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Jornada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveJornada)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
