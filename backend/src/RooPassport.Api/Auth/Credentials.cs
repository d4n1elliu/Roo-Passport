namespace RooPassport.Api.Auth;

/// <summary>What the sign-in form sends. Either may be missing from a malformed request.</summary>
internal sealed record Credentials(string? Email, string? Password);
