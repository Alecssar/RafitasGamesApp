namespace RafitasGames.Application.Features.Apartados.Dtos;

public sealed record CrearApartadoSolicitudDto(
    string NombreCliente,
    string TelefonoCliente,
    int ClaveConsola,
    DateTime FechaHoraReservada
);
