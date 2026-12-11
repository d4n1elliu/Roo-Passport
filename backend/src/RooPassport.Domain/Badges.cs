namespace RooPassport.Domain;

public static class Badges
{
    /// <summary>How many times the thing a badge rewards has to happen before it is earned.</summary>
    public static IReadOnlyDictionary<BadgeId, int> Goals { get; } = new Dictionary<BadgeId, int>
    {
        [BadgeId.FirstShift] = 1,
        [BadgeId.ReliableVolunteer] = 3,
        [BadgeId.NewcomerMentor] = 1,
        [BadgeId.EventHero] = 2,
        [BadgeId.BriefingAce] = 1,
    };

    /// <summary>
    /// How far a volunteer is towards each badge, counted from ledger merits and briefing results only. The count
    /// stops at the goal, so a badge is earned exactly when the two are equal.
    /// </summary>
    public static IReadOnlyDictionary<BadgeId, int> Progress(
        IReadOnlyCollection<LedgerKind> ledger,
        IReadOnlyCollection<BriefingResult> briefings)
    {
        ArgumentNullException.ThrowIfNull(ledger);
        ArgumentNullException.ThrowIfNull(briefings);
        int Count(LedgerKind kind) => ledger.Count(entry => entry == kind);

        var tally = new Dictionary<BadgeId, int>
        {
            [BadgeId.FirstShift] = Count(LedgerKind.Completion),
            [BadgeId.ReliableVolunteer] = Count(LedgerKind.OnTime),
            [BadgeId.NewcomerMentor] = Count(LedgerKind.Mentored),
            [BadgeId.EventHero] = Count(LedgerKind.Feedback),
            [BadgeId.BriefingAce] = briefings.Count(briefing => briefing.Score == briefing.OutOf),
        };
        return tally.ToDictionary(entry => entry.Key, entry => Math.Min(entry.Value, Goals[entry.Key]));
    }
}
