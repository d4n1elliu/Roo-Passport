using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Api.Selection;
using RooPassport.Api.Shifts;
using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;
using RooPassport.Infrastructure.Seed;

namespace RooPassport.Api.Demo;

/// <summary>
/// What only a demo or development server offers: putting the data back, and the scripted Shift Missions scenario.
/// A server without a demo password answers as if these did not exist.
/// </summary>
internal static class DemoEndpoints
{
    public static void MapDemo(this IEndpointRouteBuilder app)
    {
        var demo = app.MapGroup("/demo").AddEndpointFilter(async (context, next) =>
        {
            var configuration = context.HttpContext.RequestServices.GetRequiredService<IConfiguration>();
            return string.IsNullOrEmpty(configuration[AuthEndpoints.DemoPasswordSetting])
                ? TypedResults.Problem(
                    title: "Not found",
                    detail: "This server is not a demo.",
                    statusCode: StatusCodes.Status404NotFound)
                : await next(context);
        });
        demo.MapDelete("/data", ResetAsync);
        demo.MapGet("/mission", GetMissionAsync);
        demo.MapPost("/mission/stamps", StampAsync);
    }

    private static async Task<IResult> ResetAsync(
        RooPassportDbContext database,
        TimeProvider time,
        CancellationToken cancellationToken)
    {
        await DemoData.ResetAsync(database, time.GetUtcNow(), cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<IResult> GetMissionAsync(RooPassportDbContext database, CancellationToken cancellationToken)
    {
        var listingUrl = await database.EventListings
            .Where(listing => listing.Name == DemoMission.EventName)
            .Select(listing => listing.ListingUrl)
            .SingleAsync(cancellationToken);
        var cast = await LoadCastAsync(database, cancellationToken);
        VolunteerRef Candidate(string email) => new(cast[email].Id, cast[email].Name);

        return TypedResults.Ok(new MissionResponse(
            DemoMission.EventName,
            listingUrl,
            DemoMission.TaskTitle,
            DemoMission.Duties,
            DemoMission.MeetingPlace,
            DemoMission.MeetTime,
            DemoMission.LateTime,
            DemoMission.Hours,
            LeadName: cast[DemoMission.LeadEmail].Name,
            Candidate(DemoMission.BuddyEmail),
            [.. DemoMission.WaitlistEmails.Select(Candidate)]));
    }

    private static async Task<IResult> StampAsync(
        MissionStampRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var cast = await LoadCastAsync(database, cancellationToken);
        var volunteer = DemoMission.WaitlistEmails
            .Prepend(DemoMission.BuddyEmail)
            .Select(email => cast[email])
            .FirstOrDefault(user => user.Id == request.VolunteerId);
        if (volunteer is null || request.OnTime is not { } onTime)
        {
            return Problems.Invalid("Name a volunteer from the mission.");
        }

        // Replaying the scenario must not stamp the same Passport twice.
        if (!await database.ShiftRecords.AnyAsync(record => record.Stamp && record.UserId == volunteer.Id, cancellationToken))
        {
            var date = await database.EventListings
                .Where(listing => listing.Name == DemoMission.EventName)
                .Select(listing => listing.StartDate)
                .SingleAsync(cancellationToken);
            var recognition = new Recognition(onTime, Mentored: false, Feedback: false);
            database.ShiftRecords.Add(new ShiftRecord
            {
                UserId = volunteer.Id,
                EventName = DemoMission.EventName,
                Date = date,
                TaskTitle = DemoMission.TaskTitle,
                Skill = DemoMission.Skill,
                Hours = DemoMission.Hours,
                OnTime = onTime,
                Mentored = false,
                Feedback = false,
                Stamp = true,
            });
            database.LedgerEntries.AddRange(Ledger.MeritsFor(recognition).Select(kind => new LedgerEntry
            {
                UserId = volunteer.Id,
                EventName = DemoMission.EventName,
                Date = date,
                Kind = kind,
                Source = LedgerSource.Scenario,
            }));
            await database.SaveChangesAsync(cancellationToken);
        }

        var points = Ledger.BalanceOf(await database.LedgerEntries
            .Where(entry => entry.UserId == volunteer.Id)
            .OrderBy(entry => entry.Id)
            .Select(entry => entry.Kind)
            .ToListAsync(cancellationToken));
        return TypedResults.Ok(new MissionStampResponse(points, Points.TierFor(points)?.Name));
    }

    /// <summary>The mission's people by email, with the names they go by now.</summary>
    private static Task<Dictionary<string, User>> LoadCastAsync(RooPassportDbContext database, CancellationToken cancellationToken)
    {
        var emails = DemoMission.WaitlistEmails.Append(DemoMission.BuddyEmail).Append(DemoMission.LeadEmail).ToList();
        return database.Users
            .AsNoTracking()
            .Where(user => emails.Contains(user.Email))
            .ToDictionaryAsync(user => user.Email, cancellationToken);
    }
}
