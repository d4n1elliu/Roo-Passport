using RooPassport.Domain.Entities;

namespace RooPassport.Api.Volunteers;

/// <summary>How a volunteer appears on their Passport and to organisers.</summary>
internal sealed record ProfileRequest(string? Name, Avatar? Avatar);

internal sealed record ProfileResponse(string Name, Avatar Avatar);
