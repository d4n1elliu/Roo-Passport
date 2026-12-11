namespace RooPassport.Domain;

/// <summary>A tier is reached once a volunteer's points are at or above <paramref name="At"/>.</summary>
public sealed record Tier(string Name, int At);
