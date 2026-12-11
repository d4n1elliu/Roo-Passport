using RooPassport.Domain.Entities;

namespace RooPassport.Api.Selection;

internal static class Offers
{
    /// <summary>The offer of a task to a candidate, stamping the reason with their current match score.</summary>
    public static Shift Create(Posting posting, PostingTask task, Candidate candidate, string why) => new()
    {
        PostingId = posting.Id,
        TaskId = task.Id,
        UserId = candidate.UserId,
        Status = ShiftStatus.Offered,
        OfferReason = $"{why} · {candidate.Total}/100 match",
        Score = candidate.Total,
    };
}
