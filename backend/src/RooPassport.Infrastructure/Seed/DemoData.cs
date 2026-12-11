using Microsoft.EntityFrameworkCore;

namespace RooPassport.Infrastructure.Seed;

/// <summary>The data the demo starts with. Every person in it is fictional.</summary>
internal static class DemoData
{
    public static async Task SeedIfEmptyAsync(
        RooPassportDbContext database,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (await database.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var people = DemoPeople.Create();
        var postings = DemoPostings.Create(now);

        database.Users.AddRange(people.Values);
        database.EventListings.AddRange(DemoEvents.Create());
        database.Postings.AddRange(postings);
        database.Applications.AddRange(
            postings.SelectMany(posting => DemoPostings.CreateApplications(posting, people)));
        database.RoleTemplates.AddRange(DemoPostings.CreateTemplates());
        database.ShiftRecords.AddRange(DemoHistory.CreateRecords(people));
        database.LedgerEntries.AddRange(DemoHistory.CreateLedger(people));
        database.BriefingScores.AddRange(DemoHistory.CreateBriefingScores(people));

        await database.SaveChangesAsync(cancellationToken);
    }
}
