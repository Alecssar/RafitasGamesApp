using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using RafitasGames.Domain.Entities;

namespace RafitasGames.Infrastructure.Persistence.Configurations;

public class EstadoApartadoConfiguration : IEntityTypeConfiguration<EstadoApartado>
{
    public void Configure(EntityTypeBuilder<EstadoApartado> builder)
    {
        builder.ToTable("EstadoApartado");
        builder.HasKey(e => e.ClaveEstadoApartado);
    }
}
