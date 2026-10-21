using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class PromocionConfiguration : IEntityTypeConfiguration<Promocion>
{
    public void Configure(EntityTypeBuilder<Promocion> builder)
    {
        builder.ToTable("Promocion");
        builder.HasKey(e => e.ClavePromocion);

        builder.HasOne<TipoConsola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTipoConsola)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
