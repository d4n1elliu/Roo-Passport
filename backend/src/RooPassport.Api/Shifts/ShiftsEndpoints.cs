using System.Security.Claims;

using RooPassport.Api.Auth;
using RooPassport.Api.Selection;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

/// <summary>What a volunteer does with their own shift. Anyone else's shift answers as if it did not exist.</summary>
internal static class ShiftsEndpoints
{
    public static void MapShifts(this IEndpointRouteBuilder app)
    {
        var shift = app.MapGroup("/shifts/{shiftId:guid}").RequireAuthorization(Policies.Volunteer);
        shift.MapPost("/release", ReleaseAsync);
        shift.MapPut("/late", SetLateAsync);
        shift.MapPost("/late-arrival", AskLateArrivalAsync);
        shift.MapGet("/briefing", GetBriefingAsync);
        shift.MapPost("/briefing", CompleteBriefingAsync);
    }

    private static async Task<IResult> ReleaseAsync(
        Guid shiftId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        TimeProvider time,
        CancellationToken cancellationToken)
    {
        var userId = principal.UserId();
        if (await FoundShift.FindOwnAsync(database, shiftId, userId, cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        var (shift, posting, _) = found;
        if (shift.Status is ShiftStatus.CheckedIn or ShiftStatus.Verified)
        {
            return Problems.Conflict("A shift cannot be released after check-in.");
        }

        // Declining an offer costs nothing: only a spot the volunteer had confirmed can be released late.
        var late = shift.Status == ShiftStatus.Confirmed
            && Ledger.IsLateRelease(MeetingTime.HoursUntil(posting, time.GetUtcNow()));
        if (late)
        {
            LedgerEntries.Add(database, userId, posting, LedgerSource.Volunteer, LedgerKind.LateRelease);
        }

        var replacedBy = (await SelectionBoard.LoadAsync(database, posting, cancellationToken)).HandOn(shift, noShow: false);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new ReleaseResponse(replacedBy, late ? -Ledger.PointsFor(LedgerKind.LateRelease) : 0));
    }

    private static async Task<IResult> SetLateAsync(
        Guid shiftId,
        LateRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await FoundShift.FindOwnAsync(database, shiftId, principal.UserId(), cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        if (request.Late is not { } late)
        {
            return Problems.Invalid("Say whether you are running late.");
        }

        var shift = found.Shift;
        if (shift.Status != ShiftStatus.Confirmed)
        {
            return Problems.Conflict("Only a confirmed shift can be flagged as late.");
        }

        shift.Late = late;
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await ShiftResponses.CreateAsync(database, shift, cancellationToken));
    }

    private static async Task<IResult> AskLateArrivalAsync(
        Guid shiftId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await FoundShift.FindOwnAsync(database, shiftId, principal.UserId(), cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        var shift = found.Shift;
        if (shift is not { Status: ShiftStatus.Offered, LateArrival: null })
        {
            return Problems.Conflict("Only a new offer can be answered with a late arrival.");
        }

        shift.LateArrival = LateArrival.Asked;
        // Counted as late from here on, so "on time" starts unticked when the shift is verified.
        shift.Late = true;
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await ShiftResponses.CreateAsync(database, shift, cancellationToken));
    }

    private static async Task<IResult> GetBriefingAsync(
        Guid shiftId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken) =>
        await FoundShift.FindOwnAsync(database, shiftId, principal.UserId(), cancellationToken) is { } found
            ? TypedResults.Ok(Relays.BriefingFor(found.Posting, found.Task))
            : Problems.NotFound("shift");

    private static async Task<IResult> CompleteBriefingAsync(
        Guid shiftId,
        BriefingResultRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var userId = principal.UserId();
        if (await FoundShift.FindOwnAsync(database, shiftId, userId, cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        var (shift, posting, task) = found;
        var outOf = task.Scenarios.Count;
        if (request.Score is not (>= 0 and var score) || score > outOf)
        {
            return Problems.Invalid("That score is not possible.");
        }

        if (shift.Status != ShiftStatus.Offered)
        {
            return Problems.Conflict("This briefing has already been completed.");
        }

        if (shift.LateArrival == LateArrival.Asked)
        {
            return Problems.Conflict("The organiser has not decided on your late arrival yet.");
        }

        shift.Status = ShiftStatus.Confirmed;
        shift.PassCode = PassCodes.Issue();
        // A briefing with no scenarios has no score, so it leaves no result to average or reward.
        if (outOf > 0)
        {
            database.BriefingScores.Add(new BriefingScore
            {
                UserId = userId,
                PostingId = posting.Id,
                EventName = posting.EventName,
                TaskTitle = task.Title,
                Score = score,
                OutOf = outOf,
            });
        }

        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await ShiftResponses.CreateAsync(database, shift, cancellationToken));
    }
}
