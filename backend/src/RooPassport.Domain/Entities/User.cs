namespace RooPassport.Domain.Entities;

public sealed class User
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    public required string Email { get; set; }

    public required string Name { get; set; }

    public required UserRole Role { get; init; }

    /// <summary>Null for someone who cannot sign in, such as a volunteer an organiser added at the door.</summary>
    public string? PasswordHash { get; set; }

    /// <summary>Present for volunteers only.</summary>
    public VolunteerProfile? Profile { get; set; }
}
