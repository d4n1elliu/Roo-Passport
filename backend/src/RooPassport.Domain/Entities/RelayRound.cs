namespace RooPassport.Domain.Entities;

/// <summary>One round of the Skills Relay: cards to put on the right destination.</summary>
public sealed class RelayRound
{
    public required string Key { get; init; }

    public required string Title { get; init; }

    public required string Instruction { get; init; }

    public IList<RelayDestination> Destinations { get; init; } = [];

    public IList<RelayCard> Cards { get; init; } = [];
}
