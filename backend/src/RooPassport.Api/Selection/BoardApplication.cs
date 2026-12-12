namespace RooPassport.Api.Selection;

/// <summary>What a volunteer asked for at the posting: a first choice, other tasks they would take, and their times.</summary>
internal sealed record BoardApplication(Guid TaskId, IReadOnlyList<Guid> AlsoTaskIds, IReadOnlyList<Guid> SlotIds)
{
    /// <summary>Every task the volunteer said they would take counts as chosen, not only the first one.</summary>
    public bool Chose(Guid taskId) => TaskId == taskId || AlsoTaskIds.Contains(taskId);
}
