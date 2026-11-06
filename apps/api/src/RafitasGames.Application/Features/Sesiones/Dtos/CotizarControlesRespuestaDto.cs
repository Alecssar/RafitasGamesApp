namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record CotizarControlesRespuestaDto(
    int ClaveSesionJuego,
    int CantidadActual,
    int CantidadAgregar,
    int CantidadResultante,
    decimal PrecioUnitarioControlExtra,
    decimal ImporteAdicional,
    decimal ImporteControlesExtraTotal
);
