namespace RooPassport.Infrastructure.Seed;

/// <summary>
/// The scripted Shift Missions scenario: a check-in buddy's shift at one of the demo's event listings, played by
/// four of the demo's people. Its roster and passes are made up.
/// </summary>
public static class DemoMission
{
    /// <summary>The name of the event listing the scenario is set at.</summary>
    public const string EventName = "Hacks of Kindness";

    public const string MeetingPlace = "Demo welcome desk";
    public const double Hours = 2;

    public static TimeOnly MeetTime { get; } = new(8, 45);

    /// <summary>When a volunteer who cannot make the meeting time says they can arrive.</summary>
    public static TimeOnly LateTime { get; } = new(9, 10);

    public static string TaskTitle => DemoTask.Buddy.Title;

    public static string Skill => DemoTask.Buddy.Skill;

    public static IReadOnlyList<string> Duties => DemoTask.Buddy.Duties;

    public static string LeadEmail { get; } = DemoPeople.EmailOf(DemoPeople.Alex);

    /// <summary>Who holds the place when the scenario starts.</summary>
    public static string BuddyEmail { get; } = DemoPeople.EmailOf(DemoPeople.Sam);

    /// <summary>Who is offered the place next, in order.</summary>
    public static IReadOnlyList<string> WaitlistEmails { get; } =
        [DemoPeople.EmailOf(DemoPeople.Maya), DemoPeople.EmailOf(DemoPeople.Ellie)];
}
