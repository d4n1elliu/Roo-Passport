namespace RooPassport.Domain.Entities;

public sealed class RelayCard
{
    public required string Key { get; init; }

    public required string Label { get; init; }

    public required string Detail { get; init; }

    /// <summary>The key of the one destination this card belongs on.</summary>
    public required string Destination { get; init; }

    /// <summary>Shown when the card is put on the wrong destination.</summary>
    public required string Feedback { get; init; }
}
