namespace RooPassport.Domain.Entities;

/// <summary>A place on a task offered to a volunteer, followed through to verification.</summary>
public sealed class Shift
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid PostingId { get; init; }

    public Guid TaskId { get; init; }

    public Guid UserId { get; init; }

    public required ShiftStatus Status { get; set; }

    /// <summary>Why this volunteer was offered the place, in words shown to them.</summary>
    public required string OfferReason { get; init; }

    /// <summary>Their match score out of 100 when the offer was made.</summary>
    public required int Score { get; init; }

    /// <summary>True when the volunteer has flagged they are running late.</summary>
    public bool Late { get; set; }

    public LateArrival? LateArrival { get; set; }

    /// <summary>The code on the volunteer's event pass. Issued when the briefing is done, so null until then.</summary>
    public string? PassCode { get; set; }
}
