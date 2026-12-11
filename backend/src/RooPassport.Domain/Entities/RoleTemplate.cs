namespace RooPassport.Domain.Entities;

/// <summary>A role kept from an earlier posting, ready to start a new one from.</summary>
public sealed class RoleTemplate
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Name { get; init; }

    public required string MeetingPlace { get; init; }

    public IList<RoleTemplateTask> Tasks { get; init; } = [];
}
