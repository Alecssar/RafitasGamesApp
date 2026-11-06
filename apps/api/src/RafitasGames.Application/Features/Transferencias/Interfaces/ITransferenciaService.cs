using RafitasGames.Application.Features.Transferencias.Dtos;

namespace RafitasGames.Application.Features.Transferencias.Interfaces;

public interface ITransferenciaService
{
    Task<IReadOnlyList<TransferenciaDto>> ObtenerTodasAsync(
        CancellationToken cancellationToken = default);

    // Solo el Dueño verifica que el dinero llegó a la cuenta.
    Task<TransferenciaDto> VerificarAsync(
        int clavePago,
        CancellationToken cancellationToken = default);
    Task<TransferenciaDto> RechazarAsync(
    int clavePago,
    CancellationToken cancellationToken = default);
}
