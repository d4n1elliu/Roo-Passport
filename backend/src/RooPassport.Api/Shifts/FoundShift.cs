using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

/// <summary>A shift with the posting and task it belongs to. The posting has its slots and tasks loaded.</summary>
internal sealed record FoundShift(Shift Shift, Posting Posting, PostingTask Task)
{
    public static async Task<FoundShift?> FindAsync(
        RooPassportDbContext database,
        Guid shiftId,
        CancellationToken cancellationToken)
    {
        var shift = await database.Shifts.SingleOrDefaultAsync(shift => shift.Id == shiftId, cancellationToken);
        if (shift is null)
        {
            return null;
        }

        var posting = await database.Postings
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .SingleAsync(posting => posting.Id == shift.PostingId, cancellationToken);
        return new FoundShift(shift, posting, posting.Tasks.Single(task => task.Id == shift.TaskId));
    }

    /// <summary>The shift behind an id, but only when it belongs to this volunteer.</summary>
    public static async Task<FoundShift?> FindOwnAsync(
        RooPassportDbContext database,
        Guid shiftId,
        Guid userId,
        CancellationToken cancellationToken) =>
        await FindAsync(database, shiftId, cancellationToken) is { } found && found.Shift.UserId == userId
            ? found
            : null;
}
