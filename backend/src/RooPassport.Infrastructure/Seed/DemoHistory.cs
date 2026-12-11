using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>What the demo's volunteers did at five past events, from before the app kept postings.</summary>
internal static class DemoHistory
{
    private static readonly PastEvent Hack = new("MLAI Winter Hack Night", new DateOnly(2026, 6, 12), 4);
    private static readonly PastEvent Papers = new("Paper Reading Club", new DateOnly(2026, 7, 9), 2);
    private static readonly PastEvent Clinic = new("Prompt Engineering Clinic", new DateOnly(2026, 8, 6), 3);
    private static readonly PastEvent Demo = new("Founders Demo Day", new DateOnly(2026, 9, 17), 5);
    private static readonly PastEvent Study = new("LLM Study Group", new DateOnly(2026, 10, 22), 2);

    private static readonly Attended[] Shifts =
    [
        new(DemoPeople.Alex, Hack, DemoTask.Buddy, Feedback: true),
        new(DemoPeople.Alex, Papers, DemoTask.Floor),
        new(DemoPeople.Alex, Clinic, DemoTask.Lead, Mentored: true, Feedback: true),
        new(DemoPeople.Alex, Demo, DemoTask.Lead, Mentored: true),
        new(DemoPeople.Alex, Study, DemoTask.Lead, Feedback: true),
        new(DemoPeople.Ellie, Hack, DemoTask.Buddy),
        new(DemoPeople.Ellie, Clinic, DemoTask.Floor),
        new(DemoPeople.Ellie, Demo, DemoTask.Floor, Feedback: true),
        new(DemoPeople.Jordan, Papers, DemoTask.Buddy),
        new(DemoPeople.Jordan, Study, DemoTask.Floor, OnTime: false),
        new(DemoPeople.Aria, Hack, DemoTask.Buddy),
        new(DemoPeople.Aria, Papers, DemoTask.Floor, Feedback: true),
        new(DemoPeople.Aria, Demo, DemoTask.Floor, OnTime: false, Mentored: true),
        new(DemoPeople.Aria, Study, DemoTask.Floor, Feedback: true),
    ];

    // Confirmed shifts the volunteer missed. They match the no-shows in the person's track.
    private static readonly (string Person, PastEvent Event)[] NoShows =
    [
        (DemoPeople.Jordan, Hack),
        (DemoPeople.Jordan, Clinic),
    ];

    // First-try briefing scores.
    private static readonly (string Person, PastEvent Event, DemoTask Task, int Score)[] Games =
    [
        (DemoPeople.Alex, Clinic, DemoTask.Lead, 3),
        (DemoPeople.Alex, Demo, DemoTask.Lead, 3),
        (DemoPeople.Ellie, Demo, DemoTask.Floor, 2),
        (DemoPeople.Jordan, Study, DemoTask.Floor, 1),
        (DemoPeople.Aria, Demo, DemoTask.Floor, 3),
        (DemoPeople.Aria, Study, DemoTask.Floor, 2),
    ];

    public static ShiftRecord[] CreateRecords(IReadOnlyDictionary<string, User> people) =>
    [
        .. Shifts.Select(shift => new ShiftRecord
        {
            UserId = people[shift.Person].Id,
            EventName = shift.Event.Name,
            Date = shift.Event.Date,
            TaskTitle = shift.Task.Title,
            Skill = shift.Task.Skill,
            Hours = shift.Event.Hours,
            OnTime = shift.OnTime,
            Mentored = shift.Mentored,
            Feedback = shift.Feedback,
        }),
    ];

    /// <summary>Merits and no-shows in date order, so each volunteer's balance runs the way it happened.</summary>
    public static LedgerEntry[] CreateLedger(IReadOnlyDictionary<string, User> people)
    {
        var merits = Shifts.SelectMany(shift => Ledger
            .MeritsFor(new Recognition(shift.OnTime, shift.Mentored, shift.Feedback))
            .Select(kind => (shift.Person, shift.Event, Kind: kind)));
        var noShows = NoShows.Select(missed => (missed.Person, missed.Event, Kind: LedgerKind.NoShow));

        return
        [
            .. merits.Concat(noShows).OrderBy(entry => entry.Event.Date).Select(entry => new LedgerEntry
            {
                UserId = people[entry.Person].Id,
                EventName = entry.Event.Name,
                Date = entry.Event.Date,
                Kind = entry.Kind,
                Source = LedgerSource.Organiser,
            }),
        ];
    }

    public static BriefingScore[] CreateBriefingScores(IReadOnlyDictionary<string, User> people) =>
    [
        .. Games.Select(game => new BriefingScore
        {
            UserId = people[game.Person].Id,
            EventName = game.Event.Name,
            TaskTitle = game.Task.Title,
            Score = game.Score,
            OutOf = game.Task.CreateScenarios().Count,
        }),
    ];

    private sealed record PastEvent(string Name, DateOnly Date, double Hours);

    private sealed record Attended(
        string Person,
        PastEvent Event,
        DemoTask Task,
        bool OnTime = true,
        bool Mentored = false,
        bool Feedback = false);
}
