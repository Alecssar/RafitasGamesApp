using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class EstadoConsolaConfiguration : IEntityTypeConfiguration<EstadoConsola>
{
    public void Configure(EntityTypeBuilder<EstadoConsola> builder)
    {
        builder.ToTable("EstadoConsola");
        builder.HasKey(e => e.ClaveEstadoConsola);
    }
}
