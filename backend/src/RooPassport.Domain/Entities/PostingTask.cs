namespace RooPassport.Domain.Entities;

public sealed class PostingTask
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid PostingId { get; init; }

    public required int Position { get; init; }

    /// <summary>The role this task belongs to, such as "Check-in". Tasks in one role are alike.</summary>
    public required string RoleName { get; init; }

    public required string Title { get; init; }

    public required string Summary { get; init; }

    public required string Skill { get; init; }

    public required Gate Gate { get; init; }

    public IList<string> Duties { get; init; } = [];

    public required string MeetingPlace { get; init; }

    public required int Seats { get; init; }

    /// <summary>Empty for a task an organiser created by hand: its briefing is the duties alone.</summary>
    public IList<Scenario> Scenarios { get; init; } = [];
}
