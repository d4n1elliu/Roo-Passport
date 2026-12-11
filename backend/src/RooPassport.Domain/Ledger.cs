namespace RooPassport.Domain;

public static class Ledger
{
    /// <summary>A confirmed spot released with less notice than this before the volunteers meet is a late release.</summary>
    public const int LateReleaseHours = 48;

    // What each demerit takes off. Declining an offer, or releasing a spot with enough notice, costs nothing.
    private const int LateReleaseDemerit = 5;
    private const int LateUnflaggedDemerit = 5;
    private const int LateReplacedDemerit = 5;
    private const int NoShowDemerit = 20;

    /// <summary>What one entry adds to the balance. Demerits are negative.</summary>
    public static int PointsFor(LedgerKind kind) => kind switch
    {
        LedgerKind.Completion => Points.Completion,
        LedgerKind.OnTime => Points.OnTime,
        LedgerKind.Mentored => Points.Mentored,
        LedgerKind.Feedback => Points.Feedback,
        LedgerKind.LateRelease => -LateReleaseDemerit,
        LedgerKind.LateUnflagged => -LateUnflaggedDemerit,
        LedgerKind.LateReplaced => -LateReplacedDemerit,
        LedgerKind.NoShow => -NoShowDemerit,
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, "Unknown ledger kind."),
    };

    /// <summary>The merit entries one verified shift earns. Their points add up to <see cref="Points.For"/> the same shift.</summary>
    public static IReadOnlyList<LedgerKind> MeritsFor(Recognition recognition)
    {
        ArgumentNullException.ThrowIfNull(recognition);
        List<LedgerKind> merits = [LedgerKind.Completion];
        if (recognition.OnTime)
        {
            merits.Add(LedgerKind.OnTime);
        }

        if (recognition.Mentored)
        {
            merits.Add(LedgerKind.Mentored);
        }

        if (recognition.Feedback)
        {
            merits.Add(LedgerKind.Feedback);
        }

        return merits;
    }

    /// <summary>
    /// Whether releasing a confirmed spot this long before the volunteers meet is a late release. An event with no
    /// published date cannot be late for, so null is never late.
    /// </summary>
    public static bool IsLateRelease(double? hoursBeforeMeeting) => hoursBeforeMeeting < LateReleaseHours;

    /// <summary>
    /// The balance after each entry, oldest first. A balance never goes below zero, so a demerit can only take what
    /// is there and points earned afterwards count in full.
    /// </summary>
    public static IReadOnlyList<int> RunningBalances(IEnumerable<LedgerKind> kinds)
    {
        ArgumentNullException.ThrowIfNull(kinds);
        var balance = 0;
        List<int> balances = [];
        foreach (var kind in kinds)
        {
            balance = Math.Max(0, balance + PointsFor(kind));
            balances.Add(balance);
        }

        return balances;
    }

    public static int BalanceOf(IEnumerable<LedgerKind> kinds) => RunningBalances(kinds) is [.., var last] ? last : 0;
}
