namespace RafitasGames.Application.Features.Apartados.Dtos;

// Estado: "Vigente" o "Atendido".
public sealed record ApartadoDto(
    int ClaveApartado,
    string Folio,
    int ClaveConsola,
    int NumeroConsola,
    string TipoConsola,
    string NombreCliente,
    string TelefonoCliente,
    DateTime FechaHoraReservada,
    string Estado,
    int ToleranciaMinutos
);
