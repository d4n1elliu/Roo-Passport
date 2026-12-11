namespace RooPassport.Domain.Entities;

/// <summary>A volunteer who left a posting. They cannot apply to it again.</summary>
public sealed class Departure
{
    public Guid PostingId { get; init; }

    public Guid UserId { get; init; }

    /// <summary>True when an organiser recorded that they missed a confirmed shift. False when they released it.</summary>
    public required bool NoShow { get; init; }
}
