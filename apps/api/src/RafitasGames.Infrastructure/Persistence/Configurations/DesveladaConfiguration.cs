using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class DesveladaConfiguration : IEntityTypeConfiguration<Desvelada>
{
    public void Configure(EntityTypeBuilder<Desvelada> builder)
    {
        builder.ToTable("Desvelada");
        builder.HasKey(e => e.ClaveDesvelada);
    }
}
