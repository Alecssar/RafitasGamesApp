using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class TipoConsolaConfiguration : IEntityTypeConfiguration<TipoConsola>
{
    public void Configure(EntityTypeBuilder<TipoConsola> builder)
    {
        builder.ToTable("TipoConsola");
        builder.HasKey(e => e.ClaveTipoConsola);
    }
}
