namespace RooPassport.Domain.Entities;

/// <summary>A time window volunteers can say they are available for.</summary>
public sealed class PostingSlot
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid PostingId { get; init; }

    public required int Position { get; init; }

    public required string Label { get; init; }

    public required TimeOnly StartTime { get; init; }

    public required TimeOnly EndTime { get; init; }

    /// <summary>The window every task is needed for. Covering it counts most towards availability.</summary>
    public required bool IsMain { get; init; }
}
