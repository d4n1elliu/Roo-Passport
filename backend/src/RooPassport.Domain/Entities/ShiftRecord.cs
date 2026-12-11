namespace RooPassport.Domain.Entities;

/// <summary>
/// A verified shift on a volunteer's Passport. It keeps its own copy of the event and task details, so the record
/// stands whatever later happens to the posting.
/// </summary>
public sealed class ShiftRecord
{
    /// <summary>Counts up, so records list in the order they were verified.</summary>
    public long Id { get; init; }

    public Guid UserId { get; init; }

    /// <summary>Null for events from before the app kept postings.</summary>
    public Guid? PostingId { get; init; }

    public required string EventName { get; init; }

    public DateOnly? Date { get; init; }

    public required string TaskTitle { get; init; }

    public required string Skill { get; init; }

    public required double Hours { get; init; }

    public required bool OnTime { get; init; }

    public required bool Mentored { get; init; }

    public required bool Feedback { get; init; }

    /// <summary>True for a stamp earned in the Shift Missions scenario.</summary>
    public bool Stamp { get; init; }
}
