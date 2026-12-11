namespace RooPassport.Domain.Entities;

/// <summary>One sign-in. The token itself is never stored, only its hash, so a copy of the table signs nobody in.</summary>
public sealed class Session
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public Guid UserId { get; init; }

    public required string TokenHash { get; init; }

    public required DateTimeOffset ExpiresAt { get; init; }
}
