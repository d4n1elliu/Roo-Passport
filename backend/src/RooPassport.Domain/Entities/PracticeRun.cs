namespace RooPassport.Domain.Entities;

/// <summary>One finished Doors Open practice run.</summary>
public sealed class PracticeRun
{
    /// <summary>Counts up, so runs list oldest first.</summary>
    public long Id { get; init; }

    public Guid UserId { get; init; }

    public required int Seconds { get; init; }

    public required int Retries { get; init; }
}
