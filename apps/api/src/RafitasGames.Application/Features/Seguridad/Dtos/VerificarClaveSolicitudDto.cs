namespace RafitasGames.Application.Features.Seguridad.Dtos;

// Rol: "Dueño" o "Encargado". Útil para el inicio de sesión.
public sealed record VerificarClaveSolicitudDto(
    string Rol,
    string Clave
);
