using Microsoft.EntityFrameworkCore;

using RooPassport.Infrastructure;

namespace RooPassport.Api.Volunteers;

internal static class PracticeRuns
{
    /// <summary>How many Doors Open runs a volunteer has finished, and the latest one.</summary>
    public static async Task<PracticeSummaryResponse> SummariseAsync(
        RooPassportDbContext database,
        Guid userId,
        CancellationToken cancellationToken)
    {
        var runs = database.PracticeRuns.Where(run => run.UserId == userId);
        return new PracticeSummaryResponse(
            await runs.CountAsync(cancellationToken),
            await runs
                .OrderByDescending(run => run.Id)
                .Select(run => new PracticeRunResponse(run.Seconds, run.Retries))
                .FirstOrDefaultAsync(cancellationToken));
    }
}
