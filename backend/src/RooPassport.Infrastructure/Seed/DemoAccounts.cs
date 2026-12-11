using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>The three demo people who can sign in. They share one password, set when the API starts.</summary>
public static class DemoAccounts
{
    /// <summary>In the order the sign-in screen lists them.</summary>
    public static IReadOnlyList<DemoAccount> All { get; } =
    [
        new(DemoPeople.EmailOf(DemoPeople.Maya), "First-time volunteer with no shifts yet"),
        new(DemoPeople.EmailOf(DemoPeople.Alex), "Experienced check-in lead with five verified shifts"),
        new(DemoPeople.EmailOf(DemoPeople.Priya), "Runs the events: sends offers and verifies shifts"),
    ];

    /// <summary>
    /// Gives each demo account the password, unless it already has it. Running on every start keeps the accounts
    /// in step with the setting, including in a database seeded before passwords existed.
    /// </summary>
    internal static async Task SetPasswordAsync(
        RooPassportDbContext database,
        IPasswordHasher<User> hasher,
        string password,
        CancellationToken cancellationToken)
    {
        var emails = All.Select(account => account.Email).ToList();
        var users = await database.Users.Where(user => emails.Contains(user.Email)).ToListAsync(cancellationToken);
        foreach (var user in users.Where(user => !HasPassword(hasher, user, password)))
        {
            user.PasswordHash = hasher.HashPassword(user, password);
        }

        await database.SaveChangesAsync(cancellationToken);
    }

    private static bool HasPassword(IPasswordHasher<User> hasher, User user, string password) =>
        user.PasswordHash is not null
        && hasher.VerifyHashedPassword(user, user.PasswordHash, password) != PasswordVerificationResult.Failed;
}
