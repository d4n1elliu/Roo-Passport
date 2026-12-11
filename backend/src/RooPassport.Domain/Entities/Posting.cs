namespace RooPassport.Domain.Entities;

/// <summary>An event opened for volunteers: its time windows, its tasks and how applicants are chosen.</summary>
public sealed class Posting
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>Postings are listed in the order they were created.</summary>
    public required DateTimeOffset CreatedAt { get; init; }

    public required string EventName { get; init; }

    public required string Host { get; init; }

    /// <summary>Null when the organiser's own listing is the only source for the date.</summary>
    public DateOnly? Date { get; init; }

    public Uri? ListingUrl { get; init; }

    public required TimeOnly MeetTime { get; init; }

    public required double Hours { get; init; }

    public required Weights Weights { get; set; }

    /// <summary>First-time volunteers are ranked ahead of everyone else, whatever their score.</summary>
    public bool PrioritiseFirstTimers { get; init; }

    public bool MlaiMembersOnly { get; init; }

    /// <summary>A Skills Relay written from the event's published programme. Null to build one from the roster.</summary>
    public PublishedRelay? PublishedRelay { get; init; }

    public IList<PostingSlot> Slots { get; init; } = [];

    public IList<PostingTask> Tasks { get; init; } = [];
}
