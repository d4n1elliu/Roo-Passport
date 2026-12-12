using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Postings;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class LeaderboardEndpoint
{
    /// <param name="scoreAgainst">A task to score everyone against. Without it each applicant is scored against their own choice.</param>
    public static async Task<IResult> GetAsync(
        Guid postingId,
        Guid? scoreAgainst,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        var against = posting.Tasks.SingleOrDefault(task => task.Id == scoreAgainst);
        if (scoreAgainst is not null && against is null)
        {
            return Problems.NotFound("task");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        var ranked = board.RankApplicants(against);
        var applicantIds = ranked.Select(row => row.Scored.Volunteer.Id).ToList();
        var records = (await database.ShiftRecords
            .Where(record => applicantIds.Contains(record.UserId))
            .OrderBy(record => record.Id)
            .Select(record => new { record.UserId, record.EventName, record.TaskTitle, record.Skill })
            .ToListAsync(cancellationToken))
            .ToLookup(record => record.UserId);

        static TaskRef Ref(PostingTask task) => new(task.Id, task.Title);
        return TypedResults.Ok(ranked.Select((row, index) =>
        {
            var (scored, task, chosen, application) = row;
            var volunteer = scored.Volunteer;
            var metrics = volunteer.Metrics;
            return new LeaderboardRowResponse(
                Rank: index + 1,
                volunteer.Id,
                volunteer.Name,
                volunteer.DaysWaiting,
                scored.Prioritised,
                ScoredTask: Ref(task),
                ChosenTask: Ref(chosen),
                AlsoTasks: [.. posting.Tasks.Where(other => application.AlsoTaskIds.Contains(other.Id)).Select(Ref)],
                EligibleTasks: [.. posting.Tasks.Where(other => board.IneligibleReason(volunteer, other) is null).Select(Ref)],
                SlotLabels: [.. posting.Slots.Where(slot => application.SlotIds.Contains(slot.Id)).Select(slot => slot.Label)],
                scored.Total,
                scored.Scores,
                new ApplicantMetricsResponse(
                    metrics.Events,
                    metrics.Hours,
                    metrics.Committed,
                    metrics.Attended,
                    metrics.Released,
                    metrics.NoShows,
                    metrics.ShowUp,
                    metrics.Punctuality,
                    metrics.BriefingAverage),
                Reliability.TierFor(metrics.Attended, metrics.OnTime, metrics.NoShows),
                History: [.. records[volunteer.Id].Reverse().Select(record => new PastShiftResponse(record.EventName, record.TaskTitle))],
                VerifiedSkills: [.. records[volunteer.Id].Select(record => record.Skill).Distinct()],
                Standing(board, volunteer, task));
        }));
    }

    private static StandingResponse Standing(SelectionBoard board, BoardVolunteer volunteer, PostingTask task)
    {
        if (board.ShiftOf(volunteer) is { } shift)
        {
            var held = board.Posting.Tasks.Single(other => other.Id == shift.TaskId);
            return new StandingResponse(StandingKind.HasShift, TaskTitle: held.Title, Status: shift.Status);
        }

        if (board.WasNoShow(volunteer))
        {
            return new StandingResponse(StandingKind.NoShow);
        }

        if (board.HasLeft(volunteer))
        {
            return new StandingResponse(StandingKind.Released);
        }

        if (board.IneligibleReason(volunteer, task) is { } reason)
        {
            return new StandingResponse(StandingKind.Ineligible, Reason: reason);
        }

        return new StandingResponse(board.HasOpenSeat(task) ? StandingKind.CanOffer : StandingKind.TaskFilled);
    }
}
