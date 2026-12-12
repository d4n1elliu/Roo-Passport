using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Api.Selection;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

/// <summary>What an organiser decides about a volunteer's shift.</summary>
internal static class ShiftDecisionsEndpoints
{
    public static void MapShiftDecisions(this IEndpointRouteBuilder app)
    {
        var shift = app.MapGroup("/shifts/{shiftId:guid}").RequireAuthorization(Policies.Organiser);
        shift.MapPut("/late-arrival/decision", DecideLateArrivalAsync);
        shift.MapPost("/removal", RemoveAsync);
        shift.MapPost("/verification", VerifyAsync);
    }

    private static async Task<IResult> DecideLateArrivalAsync(
        Guid shiftId,
        LateArrivalDecisionRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await FoundShift.FindAsync(database, shiftId, cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        if (request.Decision is not { } decision)
        {
            return Problems.Invalid("Choose to wait or to offer the place to the next person.");
        }

        var (shift, posting, _) = found;
        if (shift.LateArrival != LateArrival.Asked)
        {
            return Problems.Conflict("There is no late arrival to decide for this shift.");
        }

        var volunteerName = await NameOfAsync(database, shift.UserId, cancellationToken);
        if (decision == LateArrivalDecision.Wait)
        {
            shift.LateArrival = LateArrival.Waiting;
            await database.SaveChangesAsync(cancellationToken);
            return TypedResults.Ok(new HandoverResponse(volunteerName, ReplacedBy: null));
        }

        var replacedBy = (await SelectionBoard.LoadAsync(database, posting, cancellationToken)).HandOn(shift, noShow: false);
        if (replacedBy is null)
        {
            // Nothing is saved, so the late volunteer keeps the place when there is nobody to give it to.
            return Problems.Conflict("Nobody else eligible is waiting for this task.");
        }

        LedgerEntries.Add(database, shift.UserId, posting, LedgerSource.Organiser, LedgerKind.LateReplaced);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new HandoverResponse(volunteerName, replacedBy));
    }

    private static async Task<IResult> RemoveAsync(
        Guid shiftId,
        RemovalRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await FoundShift.FindAsync(database, shiftId, cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        if (request.Reason is not { } reason)
        {
            return Problems.Invalid("Say why the volunteer is being taken off the shift.");
        }

        var (shift, posting, _) = found;
        var noShow = reason == RemovalReason.NoShow;
        if (noShow)
        {
            if (shift.Status != ShiftStatus.Confirmed)
            {
                return Problems.Conflict("Only a confirmed shift can be recorded as a no-show.");
            }

            LedgerEntries.Add(database, shift.UserId, posting, LedgerSource.Organiser, LedgerKind.NoShow);
        }
        else if (shift.Status != ShiftStatus.Offered)
        {
            return Problems.Conflict("The briefing for this shift is already done.");
        }

        var volunteerName = await NameOfAsync(database, shift.UserId, cancellationToken);
        var replacedBy = (await SelectionBoard.LoadAsync(database, posting, cancellationToken)).HandOn(shift, noShow);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new HandoverResponse(volunteerName, replacedBy));
    }

    private static async Task<IResult> VerifyAsync(
        Guid shiftId,
        VerificationRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await FoundShift.FindAsync(database, shiftId, cancellationToken) is not { } found)
        {
            return Problems.NotFound("shift");
        }

        if (request is not { OnTime: { } onTime, Mentored: { } mentored, Feedback: { } feedback })
        {
            return Problems.Invalid("Say what applied to this shift.");
        }

        var (shift, posting, task) = found;
        if (shift.Status != ShiftStatus.CheckedIn)
        {
            return Problems.Conflict("This shift can no longer be verified.");
        }

        var recognition = new Recognition(onTime, mentored, feedback);
        shift.Status = ShiftStatus.Verified;
        database.ShiftRecords.Add(new ShiftRecord
        {
            UserId = shift.UserId,
            PostingId = posting.Id,
            EventName = posting.EventName,
            Date = posting.Date,
            TaskTitle = task.Title,
            Skill = task.Skill,
            Hours = posting.Hours,
            OnTime = onTime,
            Mentored = mentored,
            Feedback = feedback,
        });
        // Lateness the volunteer flagged ahead costs nothing beyond missing the on-time points.
        IEnumerable<LedgerKind> demerits = !onTime && !shift.Late ? [LedgerKind.LateUnflagged] : [];
        LedgerEntries.Add(
            database,
            shift.UserId,
            posting,
            LedgerSource.Organiser,
            [.. Ledger.MeritsFor(recognition), .. demerits]);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new VerificationResponse(Points.For(recognition)));
    }

    private static Task<string> NameOfAsync(RooPassportDbContext database, Guid userId, CancellationToken cancellationToken) =>
        database.Users.Where(user => user.Id == userId).Select(user => user.Name).SingleAsync(cancellationToken);
}
