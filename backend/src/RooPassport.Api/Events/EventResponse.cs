using RooPassport.Domain.Entities;

namespace RooPassport.Api.Events;

internal sealed record EventResponse(
    Guid Id,
    string Name,
    EventKind Kind,
    DateOnly StartDate,
    DateOnly EndDate,
    TimeOnly? StartTime,
    TimeOnly? EndTime,
    string Venue,
    Uri ListingUrl,
    Uri? CoverUrl,
    string? CoverBackground);
