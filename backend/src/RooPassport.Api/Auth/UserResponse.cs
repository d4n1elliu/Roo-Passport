using RooPassport.Domain.Entities;

namespace RooPassport.Api.Auth;

internal sealed record UserResponse(Guid Id, string Name, UserRole Role)
{
    public static UserResponse From(User user) => new(user.Id, user.Name, user.Role);
}
