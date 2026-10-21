using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class TipoArticuloConfiguration : IEntityTypeConfiguration<TipoArticulo>
{
    public void Configure(EntityTypeBuilder<TipoArticulo> builder)
    {
        builder.ToTable("TipoArticulo");
        builder.HasKey(e => e.ClaveTipoArticulo);
    }
}
