namespace RooPassport.Domain.Entities;

/// <summary>One merit or demerit. A volunteer's points are the running balance of their entries.</summary>
public sealed class LedgerEntry
{
    /// <summary>Counts up, so entries list in the order they were recorded.</summary>
    public long Id { get; init; }

    public Guid UserId { get; init; }

    public required string EventName { get; init; }

    public DateOnly? Date { get; init; }

    public required LedgerKind Kind { get; init; }

    public required LedgerSource Source { get; init; }
}
