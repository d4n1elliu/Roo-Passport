using System.Security.Cryptography;

namespace RooPassport.Api.Shifts;

internal static class PassCodes
{
    private const int CodeBytes = 4;

    /// <summary>A new event pass code, such as VP-3F9A1C07. Short enough to read out and type at the check-in desk.</summary>
    public static string Issue() => $"VP-{Convert.ToHexString(RandomNumberGenerator.GetBytes(CodeBytes))}";
}
