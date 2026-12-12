using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class CheckInsEndpoint
{
    /// <summary>Checks in the volunteer whose event pass carries the code, however it was read.</summary>
    public static async Task<IResult> CheckInAsync(
        Guid postingId,
        CheckInRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (!await database.Postings.AnyAsync(posting => posting.Id == postingId, cancellationToken))
        {
            return Problems.NotFound("posting");
        }

        // Capitals and spaces around the code do not matter.
        if (request.PassCode?.Trim().ToUpperInvariant() is not { Length: > 0 } passCode)
        {
            return Problems.Invalid("Enter the pass code.");
        }

        var shift = await database.Shifts
            .SingleOrDefaultAsync(shift => shift.PostingId == postingId && shift.PassCode == passCode, cancellationToken);
        if (shift is null)
        {
            return Problems.NotFound("pass for this event");
        }

        var volunteerName = await database.Users
            .Where(user => user.Id == shift.UserId)
            .Select(user => user.Name)
            .SingleAsync(cancellationToken);
        // A pass exists only once the briefing is done, so a shift that is not confirmed is already past check-in.
        if (shift.Status != ShiftStatus.Confirmed)
        {
            return Problems.Conflict($"{volunteerName} is already checked in.");
        }

        shift.Status = ShiftStatus.CheckedIn;
        await database.SaveChangesAsync(cancellationToken);
        var taskTitle = await database.PostingTasks
            .Where(task => task.Id == shift.TaskId)
            .Select(task => task.Title)
            .SingleAsync(cancellationToken);
        return TypedResults.Ok(new CheckInResponse(volunteerName, taskTitle));
    }
}
