using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Postings;

internal static class PostingQueries
{
    /// <summary>The posting with its slots and tasks in their own order, or null when there is no such posting.</summary>
    public static Task<Posting?> FindPostingAsync(
        this RooPassportDbContext database,
        Guid postingId,
        CancellationToken cancellationToken) =>
        database.Postings
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .SingleOrDefaultAsync(posting => posting.Id == postingId, cancellationToken);
}
