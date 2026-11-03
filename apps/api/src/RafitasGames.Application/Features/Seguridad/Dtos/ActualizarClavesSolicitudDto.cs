namespace RafitasGames.Application.Features.Seguridad.Dtos;

// Para cambiar la clave del Dueño se pide la clave actual
// (excepto la primera vez, cuando todavía no existe).
public sealed record ActualizarClavesSolicitudDto(
    string? ClaveActualDueno,
    string? NuevaClaveDueno,
    string? NuevaClaveEncargado
);
