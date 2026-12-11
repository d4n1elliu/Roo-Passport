using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

internal static class ShiftResponses
{
    /// <summary>The shift as its volunteer sees it, with the quiz result and points recorded for it so far.</summary>
    public static async Task<ShiftResponse> CreateAsync(
        RooPassportDbContext database,
        Shift shift,
        CancellationToken cancellationToken)
    {
        var briefing = await database.BriefingScores
            .Where(score => score.UserId == shift.UserId && score.PostingId == shift.PostingId)
            .OrderBy(score => score.Id)
            .Select(score => new BriefingScoreResponse(score.Score, score.OutOf))
            .FirstOrDefaultAsync(cancellationToken);
        var recognition = await database.ShiftRecords
            .Where(record => record.UserId == shift.UserId && record.PostingId == shift.PostingId)
            .OrderBy(record => record.Id)
            .Select(record => new Recognition(record.OnTime, record.Mentored, record.Feedback))
            .FirstOrDefaultAsync(cancellationToken);

        return new ShiftResponse(
            shift.Id,
            shift.TaskId,
            shift.Status,
            shift.OfferReason,
            shift.Late,
            shift.LateArrival,
            shift.PassCode,
            briefing,
            recognition is null ? null : Points.For(recognition));
    }
}
