namespace RooPassport.Api.Volunteers;

/// <param name="Tier">Null below the first tier.</param>
internal sealed record StandingsRowResponse(Guid VolunteerId, string Name, int Points, string? Tier);
