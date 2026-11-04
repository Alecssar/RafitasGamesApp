namespace RafitasGames.Application.Features.Seguridad.Dtos;

// Indica si ya se registró una clave para cada rol.
public sealed record EstadoClavesDto(
    bool ClaveDuenoConfigurada,
    bool ClaveEncargadoConfigurada
);
