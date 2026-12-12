using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>The data the demo starts with. Every person in it is fictional.</summary>
public static class DemoData
{
    /// <summary>
    /// Puts the demo back to its starting state. The people keep their accounts and stay signed in, and get their
    /// starting names and avatars back. Everything else is removed and loaded again, all or nothing.
    /// </summary>
    public static async Task ResetAsync(
        RooPassportDbContext database,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(database);
        await using var transaction = await database.Database.BeginTransactionAsync(cancellationToken);

        // What points at a posting goes before the postings themselves.
        await database.Shifts.ExecuteDeleteAsync(cancellationToken);
        await database.Departures.ExecuteDeleteAsync(cancellationToken);
        await database.Applications.ExecuteDeleteAsync(cancellationToken);
        await database.ShiftRecords.ExecuteDeleteAsync(cancellationToken);
        await database.BriefingScores.ExecuteDeleteAsync(cancellationToken);
        await database.LedgerEntries.ExecuteDeleteAsync(cancellationToken);
        await database.PracticeRuns.ExecuteDeleteAsync(cancellationToken);
        await database.Postings.ExecuteDeleteAsync(cancellationToken);
        await database.RoleTemplates.ExecuteDeleteAsync(cancellationToken);
        await database.EventListings.ExecuteDeleteAsync(cancellationToken);

        var users = await database.Users.Include(user => user.Profile).ToListAsync(cancellationToken);
        Dictionary<string, User> people = [];
        foreach (var (key, start) in DemoPeople.Create())
        {
            var user = users.Single(user => user.Email == start.Email);
            user.Name = start.Name;
            if (user.Profile is { } profile && start.Profile is { } startProfile)
            {
                profile.Avatar = startProfile.Avatar;
            }

            people[key] = user;
        }

        AddEverythingElse(database, people, now);
        await database.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    internal static async Task SeedIfEmptyAsync(
        RooPassportDbContext database,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (await database.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var people = DemoPeople.Create();
        database.Users.AddRange(people.Values);
        AddEverythingElse(database, people, now);
        await database.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Everything the demo starts with apart from the people themselves.</summary>
    private static void AddEverythingElse(
        RooPassportDbContext database,
        Dictionary<string, User> people,
        DateTimeOffset now)
    {
        var postings = DemoPostings.Create(now);

        database.EventListings.AddRange(DemoEvents.Create());
        database.Postings.AddRange(postings);
        database.Applications.AddRange(
            postings.SelectMany(posting => DemoPostings.CreateApplications(posting, people)));
        database.RoleTemplates.AddRange(DemoPostings.CreateTemplates());
        database.ShiftRecords.AddRange(DemoHistory.CreateRecords(people));
        database.LedgerEntries.AddRange(DemoHistory.CreateLedger(people));
        database.BriefingScores.AddRange(DemoHistory.CreateBriefingScores(people));
    }
}
