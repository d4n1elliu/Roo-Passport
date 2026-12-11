namespace RooPassport.Domain;

/// <summary>What a verified shift is worth. Points only ever come from a shift an organiser has verified.</summary>
public static class Points
{
    public const int Completion = 20;
    public const int OnTime = 10;
    public const int Mentored = 10;
    public const int Feedback = 5;

    /// <summary>Lowest first.</summary>
    public static IReadOnlyList<Tier> Tiers { get; } = [new("Bronze", 20), new("Silver", 60), new("Gold", 110)];

    public static int For(Recognition recognition)
    {
        ArgumentNullException.ThrowIfNull(recognition);
        return Completion
            + (recognition.OnTime ? OnTime : 0)
            + (recognition.Mentored ? Mentored : 0)
            + (recognition.Feedback ? Feedback : 0);
    }

    /// <summary>The highest tier reached, or null below the first one.</summary>
    public static Tier? TierFor(int points) => Tiers.LastOrDefault(tier => points >= tier.At);

    /// <summary>The next tier to aim for, or null at the top.</summary>
    public static Tier? NextTierFor(int points) => Tiers.FirstOrDefault(tier => points < tier.At);
}
