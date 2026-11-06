using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class SesionJuegoConfiguration : IEntityTypeConfiguration<SesionJuego>
{
    public void Configure(EntityTypeBuilder<SesionJuego> builder)
    {
        builder.ToTable("SesionJuego");
        builder.HasKey(e => e.ClaveSesionJuego);

        builder.HasOne<Consola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveConsola)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Tarifa>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTarifa)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Promocion>()
            .WithMany()
            .HasForeignKey(e => e.ClavePromocion)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<PrecioControlExtra>()
            .WithMany()
            .HasForeignKey(e => e.ClavePrecioControlExtra)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Jornada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveJornada)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Desvelada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveDesvelada)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
