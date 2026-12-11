namespace RooPassport.Api.Auth;

internal sealed record SessionResponse(string Token, UserResponse User);
