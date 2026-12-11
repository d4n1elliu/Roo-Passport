using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;

namespace RooPassport.Api.Auth;

internal static class SessionTokens
{
    private const int TokenBytes = 32;

    /// <summary>A new token: random, and long enough that guessing one is not practical.</summary>
    public static string Create() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(TokenBytes));

    /// <summary>
    /// What is stored in place of the token. A fast hash is enough here, unlike for a password, because the token
    /// is random and cannot be guessed from a word list.
    /// </summary>
    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
