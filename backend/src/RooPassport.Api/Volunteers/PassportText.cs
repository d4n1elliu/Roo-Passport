using RooPassport.Domain;

namespace RooPassport.Api.Volunteers;

/// <summary>The wording a Passport shows for each badge and each kind of ledger entry.</summary>
internal static class PassportText
{
    public static IReadOnlyDictionary<BadgeId, (string Name, string How)> Badges { get; } =
        new Dictionary<BadgeId, (string, string)>
        {
            [BadgeId.FirstShift] = ("First Shift", "Complete your first verified shift."),
            [BadgeId.ReliableVolunteer] = ("Reliable Volunteer", "Arrive on time for three verified shifts."),
            [BadgeId.NewcomerMentor] = ("Newcomer Mentor", "Help a newcomer on a verified shift."),
            [BadgeId.EventHero] = ("Event Hero", "Receive positive organiser feedback on two verified shifts."),
            [BadgeId.BriefingAce] = ("Briefing Ace", "Get every question right first try in a briefing quiz."),
        };

    public static string ReasonFor(LedgerKind kind) => kind switch
    {
        LedgerKind.Completion => "Completed a verified shift",
        LedgerKind.OnTime => "Arrived on time",
        LedgerKind.Mentored => "Helped a newcomer",
        LedgerKind.Feedback => "Positive feedback from the organiser",
        LedgerKind.LateRelease => "Released a confirmed spot less than 48 hours before the event",
        LedgerKind.LateUnflagged => "Arrived late without flagging it",
        LedgerKind.LateReplaced => "Could only arrive late, and the place went to someone else",
        LedgerKind.NoShow => "Did not turn up for a confirmed shift",
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, "Unknown ledger kind."),
    };
}
