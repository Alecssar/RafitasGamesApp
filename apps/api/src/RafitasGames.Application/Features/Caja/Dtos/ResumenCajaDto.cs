namespace RafitasGames.Application.Features.Caja.Dtos;

public sealed record ResumenCajaDto(
    int ClaveJornada,
    DateTime FechaHoraApertura,
    decimal FondoInicial,
    decimal CobrosEfectivo,
    decimal Transferencias,
    decimal TotalRetirado,
    int NumeroRetiros,
    decimal EfectivoEsperado,
    IReadOnlyList<ConteoArticuloDetalleDto> ConteoInicial
);
