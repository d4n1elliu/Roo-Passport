namespace RooPassport.Domain.Entities;

/// <summary>A volunteer's first-try result at one briefing quiz.</summary>
public sealed class BriefingScore
{
    public long Id { get; init; }

    public Guid UserId { get; init; }

    /// <summary>Null for events from before the app kept postings.</summary>
    public Guid? PostingId { get; init; }

    public required string EventName { get; init; }

    public required string TaskTitle { get; init; }

    public required int Score { get; init; }

    public required int OutOf { get; init; }
}
