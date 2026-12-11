namespace RooPassport.Domain.Entities;

public sealed class RoleTemplateTask
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid RoleTemplateId { get; init; }

    public required int Position { get; init; }

    public required string Title { get; init; }

    public required string Summary { get; init; }

    public required string Skill { get; init; }

    public required Gate Gate { get; init; }

    public required int Seats { get; init; }

    public IList<string> Duties { get; init; } = [];
}
