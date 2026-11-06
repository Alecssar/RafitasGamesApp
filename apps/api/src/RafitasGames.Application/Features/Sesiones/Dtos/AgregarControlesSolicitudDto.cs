namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record AgregarControlesSolicitudDto(
    int CantidadEsperada,
    int CantidadAgregar,
    decimal ImporteAdicionalConfirmado
);
