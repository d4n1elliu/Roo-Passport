namespace RooPassport.Domain.Entities;

public sealed class RelayLink
{
    public required string Label { get; init; }

    public required Uri Url { get; init; }
}
