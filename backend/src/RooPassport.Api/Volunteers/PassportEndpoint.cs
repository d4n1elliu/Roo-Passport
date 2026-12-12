using System.Security.Claims;

using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Volunteers;

internal static class PassportEndpoint
{
    // Starts every personal Passport code, which is how a scanner tells one from an event pass.
    public const string PassportCodePrefix = "VP-ID-";

    public static async Task<IResult> GetAsync(
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var userId = principal.UserId();
        var name = await database.Users.Where(user => user.Id == userId).Select(user => user.Name).SingleAsync(cancellationToken);
        var profile = await database.VolunteerProfiles.AsNoTracking().SingleAsync(profile => profile.UserId == userId, cancellationToken);
        var records = await database.ShiftRecords
            .AsNoTracking()
            .Where(record => record.UserId == userId)
            .OrderBy(record => record.Id)
            .ToListAsync(cancellationToken);
        var briefings = await database.BriefingScores
            .AsNoTracking()
            .Where(score => score.UserId == userId)
            .OrderBy(score => score.Id)
            .ToListAsync(cancellationToken);
        var ledger = await database.LedgerEntries
            .AsNoTracking()
            .Where(entry => entry.UserId == userId)
            .OrderBy(entry => entry.Id)
            .ToListAsync(cancellationToken);
        var metrics = Metrics.From(await VolunteerHistory.LoadAsync(database, userId, cancellationToken));

        var kinds = ledger.Select(entry => entry.Kind).ToList();
        var balances = Ledger.RunningBalances(kinds);
        var points = Ledger.BalanceOf(kinds);
        var progress = Badges.Progress(kinds, [.. briefings.Select(score => new BriefingResult(score.Score, score.OutOf))]);
        var verifiedSkills = records.Select(record => record.Skill).Distinct().ToList();

        return TypedResults.Ok(new PassportResponse(
            name,
            profile.Avatar,
            profile.MemberNo,
            PassportCodePrefix + profile.MemberNo,
            points,
            Hours: records.Sum(record => record.Hours),
            Points.TierFor(points)?.Name,
            Points.NextTierFor(points),
            Points.Tiers,
            [
                .. Enum.GetValues<BadgeId>().Select(id => new BadgeResponse(
                    id,
                    PassportText.Badges[id].Name,
                    PassportText.Badges[id].How,
                    Earned: progress[id] == Badges.Goals[id],
                    new BadgeProgressResponse(progress[id], Badges.Goals[id]))),
            ],
            await PracticeRuns.SummariseAsync(database, userId, cancellationToken),
            // Skills proven on a verified shift first, then the rest the volunteer brought with them.
            [.. verifiedSkills.Union(profile.Skills).Select(skill => new SkillResponse(skill, verifiedSkills.Contains(skill)))],
            Reliability.TierFor(metrics.Attended, metrics.OnTime, metrics.NoShows),
            NoShowEvents: [.. ledger.Where(entry => entry.Kind == LedgerKind.NoShow).Select(entry => entry.EventName)],
            [
                .. records.Select(record => new PassportRecordResponse(
                    record.EventName,
                    record.Date,
                    record.TaskTitle,
                    record.Hours,
                    Points.For(new Recognition(record.OnTime, record.Mentored, record.Feedback)),
                    record.OnTime,
                    record.Mentored,
                    record.Feedback,
                    record.Stamp)),
            ],
            [.. briefings.Select(score => new BriefingRecordResponse(score.EventName, score.TaskTitle, score.Score, score.OutOf))],
            [
                .. ledger.Select((entry, index) => new LedgerEntryResponse(
                    entry.EventName,
                    entry.Date,
                    Ledger.PointsFor(entry.Kind),
                    balances[index],
                    PassportText.ReasonFor(entry.Kind),
                    entry.Source)),
            ]));
    }
}
