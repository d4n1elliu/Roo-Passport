using System.Security.Claims;

namespace RooPassport.Api.Auth;

internal static class ClaimsPrincipalExtensions
{
    /// <summary>The signed-in user's id. Only for endpoints that require sign-in, where the claim is always there.</summary>
    public static Guid UserId(this ClaimsPrincipal principal) =>
        Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty);
}
