using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class DetalleDesveladaConfiguration : IEntityTypeConfiguration<DetalleDesvelada>
{
    public void Configure(EntityTypeBuilder<DetalleDesvelada> builder)
    {
        builder.ToTable("DetalleDesvelada");
        builder.HasKey(e => e.ClaveDetalleDesvelada);

        builder.HasOne<Consola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveConsola)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Tarifa>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTarifa)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Desvelada>()
            .WithMany()
            .HasForeignKey(e => e.ClaveDesvelada)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
