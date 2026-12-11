using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>One of the three tasks every demo posting offers, and every past event recorded.</summary>
internal sealed record DemoTask(
    string RoleName,
    string Title,
    string Skill,
    string Summary,
    Gate Gate,
    string[] Duties,
    Func<IList<Scenario>> CreateScenarios)
{
    public const string CheckIn = "Check-in";
    public const string FloorRole = "Floor";

    public static DemoTask Lead { get; } = new(
        CheckIn,
        "Check-in lead",
        "Team coordination",
        "Run the front desk and support the check-in buddy.",
        Gate.LeadExperience,
        [
            "Open the check-in desk and test the guest list before doors.",
            "Pair up with the check-in buddy and show them the ropes.",
            "Escalate access or safety issues to the organiser.",
        ],
        DemoScenarios.Lead);

    public static DemoTask Buddy { get; } = new(
        CheckIn,
        "Check-in buddy",
        "Guest welcome",
        "Greet guests and hand out name tags, with the lead beside you.",
        Gate.FirstTimer,
        [
            "Greet every guest and find their name on the list.",
            "Hand out name tags and point people to the main room.",
            "Ask the check-in lead whenever you are unsure.",
        ],
        DemoScenarios.Buddy);

    public static DemoTask Floor { get; } = new(
        FloorRole,
        "Event floor support",
        "Event operations",
        "Look after seating, microphones, catering and pack-down.",
        Gate.Open,
        [
            "Set out chairs and signage, and keep walkways clear.",
            "Run the roaming microphone during Q&A.",
            "Help guests find seats, water and the bathrooms.",
        ],
        DemoScenarios.Floor);

    /// <summary>In the order a posting lists them.</summary>
    public static IReadOnlyList<DemoTask> All { get; } = [Lead, Buddy, Floor];
}
