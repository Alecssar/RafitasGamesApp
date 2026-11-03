using System.Security.Cryptography;

namespace RafitasGames.Infrastructure.Services.Seguridad;

// Las claves nunca se guardan tal cual: se guarda un "hash" PBKDF2 con sal.
// Formato guardado: PBKDF2$iteraciones$salBase64$hashBase64
public static class ClaveHasher
{
    private const int Iteraciones = 100_000;
    private const int TamanoSal = 16;
    private const int TamanoHash = 32;

    public static string Generar(string clave)
    {
        var sal = RandomNumberGenerator.GetBytes(TamanoSal);
        var hash = Rfc2898DeriveBytes.Pbkdf2(
            clave, sal, Iteraciones, HashAlgorithmName.SHA256, TamanoHash);

        return $"PBKDF2${Iteraciones}${Convert.ToBase64String(sal)}${Convert.ToBase64String(hash)}";
    }

    public static bool Verificar(string clave, string guardado)
    {
        if (string.IsNullOrEmpty(guardado))
        {
            return false;
        }

        var partes = guardado.Split('$');

        if (partes.Length != 4 ||
            partes[0] != "PBKDF2" ||
            !int.TryParse(partes[1], out var iteraciones))
        {
            return false;
        }

        try
        {
            var sal = Convert.FromBase64String(partes[2]);
            var esperado = Convert.FromBase64String(partes[3]);
            var calculado = Rfc2898DeriveBytes.Pbkdf2(
                clave, sal, iteraciones, HashAlgorithmName.SHA256, esperado.Length);

            return CryptographicOperations.FixedTimeEquals(calculado, esperado);
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
