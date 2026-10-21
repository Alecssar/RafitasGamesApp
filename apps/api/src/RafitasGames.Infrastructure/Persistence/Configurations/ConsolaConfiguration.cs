using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class ConsolaConfiguration : IEntityTypeConfiguration<Consola>
{
    public void Configure(EntityTypeBuilder<Consola> builder)
    {
        builder.ToTable("Consola");
        builder.HasKey(e => e.ClaveConsola);

        builder.HasOne<TipoConsola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveTipoConsola)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<EstadoConsola>()
            .WithMany()
            .HasForeignKey(e => e.ClaveEstadoConsola)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
