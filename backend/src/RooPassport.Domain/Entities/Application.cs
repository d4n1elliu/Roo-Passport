namespace RooPassport.Domain.Entities;

/// <summary>A volunteer asking for a task at a posting. One per volunteer and posting.</summary>
public sealed class Application
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid PostingId { get; init; }

    public Guid UserId { get; init; }

    public Guid TaskId { get; init; }

    /// <summary>Other tasks at the posting they would take if offered.</summary>
    public IList<PostingTask> AlsoTasks { get; init; } = [];

    public IList<PostingSlot> Slots { get; init; } = [];
}
