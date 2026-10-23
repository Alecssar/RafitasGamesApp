using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class ApartadoConfiguration : IEntityTypeConfiguration<Apartado>
{
    public void Configure(EntityTypeBuilder<Apartado> builder)
    {
        builder.ToTable("Apartado");
        builder.HasKey(e => e.ClaveApartado);

        builder.HasOne<Consola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveConsola)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<EstadoApartado>()
            .WithMany()
            .HasForeignKey(e => e.ClaveEstadoApartado)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
