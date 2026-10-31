namespace RafitasGames.Application.Features.Caja.Dtos;

// Estado: "Precorte" (pendiente de cierre) o "Cerrada".
// Diferencia = EfectivoContado - EfectivoEsperado (negativo = faltante).
public sealed record CorteDetalleDto(
    int ClaveCorte,
    string Folio,
    int ClaveJornada,
    DateTime FechaHoraApertura,
    DateTime? FechaHoraCierre,
    decimal FondoInicial,
    decimal CobrosEfectivo,
    decimal Transferencias,
    decimal TotalRetirado,
    decimal EfectivoEsperado,
    decimal EfectivoContado,
    decimal Diferencia,
    decimal? EfectivoFinalCaja,
    DateTime FechaHoraPrecorte,
    DateTime? FechaHoraConfirmacion,
    string Estado,
    IReadOnlyList<ConteoComparadoDto> Conteo
);
