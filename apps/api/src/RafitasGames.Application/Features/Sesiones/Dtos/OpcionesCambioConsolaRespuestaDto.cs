namespace RafitasGames.Application.Features.Sesiones.Dtos;

public sealed record ConsolaDestinoCambioDto(
    int ClaveConsola,
    int NumeroConsola,
    string TipoConsola,
    string Serie,
    bool Compatible);

public sealed record OpcionesCambioConsolaRespuestaDto(
    int ClaveSesionJuego,
    int ClaveConsolaActual,
    int NumeroConsolaActual,
    string SerieActual,
    IReadOnlyList<ConsolaDestinoCambioDto> ConsolasDisponibles);
