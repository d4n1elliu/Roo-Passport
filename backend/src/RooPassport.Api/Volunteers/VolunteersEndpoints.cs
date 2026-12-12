using System.Security.Claims;

using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Volunteers;

/// <summary>A volunteer's own record and how they appear to others.</summary>
internal static class VolunteersEndpoints
{
    private const int NameMaxLength = 50;

    public static void MapVolunteers(this IEndpointRouteBuilder app)
    {
        var volunteers = app.MapGroup("/volunteers").RequireAuthorization(Policies.Volunteer);
        volunteers.MapGet("/me/metrics", GetMetricsAsync);
        volunteers.MapGet("/me/passport", PassportEndpoint.GetAsync);
        volunteers.MapPut("/me/profile", SetProfileAsync);
        volunteers.MapPost("/me/practice-runs", AddPracticeRunAsync);
        volunteers.MapGet("/standings", ListStandingsAsync);
    }

    private static async Task<IResult> GetMetricsAsync(
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var metrics = Metrics.From(await VolunteerHistory.LoadAsync(database, principal.UserId(), cancellationToken));
        return TypedResults.Ok(new VolunteerMetricsResponse(metrics.Events, metrics.ShowUp, metrics.Punctuality));
    }

    private static async Task<IResult> SetProfileAsync(
        ProfileRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (request.Name?.Trim() is not { Length: > 0 and <= NameMaxLength } name || request.Avatar is not { } avatar)
        {
            return Problems.Invalid("Enter your name and choose an avatar.");
        }

        var userId = principal.UserId();
        var user = await database.Users.Include(user => user.Profile).SingleAsync(user => user.Id == userId, cancellationToken);
        user.Name = name;
        if (user.Profile is { } profile)
        {
            profile.Avatar = avatar;
        }

        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new ProfileResponse(name, avatar));
    }

    private static async Task<IResult> AddPracticeRunAsync(
        PracticeRunRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (request is not { Seconds: >= 1 and var seconds, Retries: >= 0 and var retries })
        {
            return Problems.Invalid("Send the seconds and retries of the run.");
        }

        var userId = principal.UserId();
        database.PracticeRuns.Add(new PracticeRun { UserId = userId, Seconds = seconds, Retries = retries });
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Json(
            await PracticeRuns.SummariseAsync(database, userId, cancellationToken),
            statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> ListStandingsAsync(RooPassportDbContext database, CancellationToken cancellationToken)
    {
        var volunteers = await database.Users
            .Where(user => user.Role == UserRole.Volunteer)
            .Select(user => new { user.Id, user.Name })
            .ToListAsync(cancellationToken);
        var kinds = (await database.LedgerEntries
            .OrderBy(entry => entry.Id)
            .Select(entry => new { entry.UserId, entry.Kind })
            .ToListAsync(cancellationToken))
            .ToLookup(entry => entry.UserId, entry => entry.Kind);

        return TypedResults.Ok(volunteers
            .Select(volunteer =>
            {
                var points = Ledger.BalanceOf(kinds[volunteer.Id]);
                return new StandingsRowResponse(volunteer.Id, volunteer.Name, points, Points.TierFor(points)?.Name);
            })
            .OrderByDescending(row => row.Points)
            .ThenBy(row => row.Name, StringComparer.InvariantCulture));
    }
}
