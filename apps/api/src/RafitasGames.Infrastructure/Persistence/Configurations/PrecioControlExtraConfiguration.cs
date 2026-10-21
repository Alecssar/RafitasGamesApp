using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class PrecioControlExtraConfiguration : IEntityTypeConfiguration<PrecioControlExtra>
{
    public void Configure(EntityTypeBuilder<PrecioControlExtra> builder)
    {
        builder.ToTable("PrecioControlExtra");
        builder.HasKey(e => e.ClavePrecioControlExtra);
    }
}
