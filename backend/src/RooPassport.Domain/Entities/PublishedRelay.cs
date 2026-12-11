namespace RooPassport.Domain.Entities;

public sealed class PublishedRelay
{
    /// <summary>One sentence shown before the relay starts, saying what it is built from.</summary>
    public required string Intro { get; init; }

    /// <summary>The organiser's own pages the relay draws on.</summary>
    public IList<RelayLink> Links { get; init; } = [];

    public IList<RelayRound> Rounds { get; init; } = [];
}
