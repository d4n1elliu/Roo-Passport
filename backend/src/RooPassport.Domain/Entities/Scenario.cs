namespace RooPassport.Domain.Entities;

/// <summary>One briefing quiz question.</summary>
public sealed class Scenario
{
    public required string Prompt { get; init; }

    public IList<string> Options { get; init; } = [];

    /// <summary>Index of the right option.</summary>
    public required int Answer { get; init; }

    /// <summary>Shown after a wrong answer as a nudge, and after the right one as the takeaway.</summary>
    public required string Coaching { get; init; }
}
