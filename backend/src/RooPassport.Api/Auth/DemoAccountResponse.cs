using RooPassport.Domain.Entities;

namespace RooPassport.Api.Auth;

internal sealed record DemoAccountResponse(string Name, UserRole Role, string Description, string Email, string Password);
