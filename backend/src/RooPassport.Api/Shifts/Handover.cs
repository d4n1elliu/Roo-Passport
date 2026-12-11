using RooPassport.Api.Selection;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

internal static class Handover
{
    private const string ReplacementReason = "Next on the waitlist after a release";

    /// <summary>
    /// Takes a volunteer off their shift and offers the place to the next eligible applicant, by the same ranking
    /// as any other offer. Nothing is saved here, so the caller decides whether the change goes ahead.
    /// </summary>
    /// <param name="noShow">True when the volunteer missed the shift, false when the place was released.</param>
    /// <returns>The name of the applicant now offered the place, or null when nobody eligible is waiting.</returns>
    public static async Task<string?> HandOnAsync(
        RooPassportDbContext database,
        FoundShift found,
        bool noShow,
        CancellationToken cancellationToken)
    {
        var (shift, posting, task) = found;
        database.Shifts.Remove(shift);
        database.Departures.Add(new Departure { PostingId = posting.Id, UserId = shift.UserId, NoShow = noShow });

        var waiting = await Candidates.RankAsync(database, posting, task, leaving: shift.UserId, cancellationToken);
        if (waiting is not [var next, ..])
        {
            return null;
        }

        database.Shifts.Add(Offers.Create(posting, task, next, ReplacementReason));
        return next.Name;
    }
}
