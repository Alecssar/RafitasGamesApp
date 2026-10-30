namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record CotizarCierreSesionRespuestaDto(
    int ClaveSesionJuego,
    long TiempoEfectivoSegundos,
    int HorasCobradas,
    decimal ImporteHoras,
    decimal ImporteControlesExtra,
    decimal Total
);
