namespace RooPassport.Domain.Entities;

/// <summary>An event shown on the events page, linking to its organiser's own listing.</summary>
public sealed class EventListing
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Name { get; init; }

    public required EventKind Kind { get; init; }

    public required DateOnly StartDate { get; init; }

    public required DateOnly EndDate { get; init; }

    /// <summary>Local to the venue. Null when the organiser has only published dates.</summary>
    public TimeOnly? StartTime { get; init; }

    public TimeOnly? EndTime { get; init; }

    public required string Venue { get; init; }

    public required Uri ListingUrl { get; init; }

    public Uri? CoverUrl { get; init; }

    /// <summary>A hex colour that fills the space around the cover. Null for the default.</summary>
    public string? CoverBackground { get; init; }
}
