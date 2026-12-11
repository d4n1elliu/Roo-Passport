using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class Candidates
{
    /// <summary>
    /// The applicants who could be offered this task right now, best match first: they hold no shift at the
    /// posting, have not left it, and are eligible for the task.
    /// </summary>
    /// <param name="posting">Loaded with its slots and tasks.</param>
    /// <param name="leaving">
    /// A volunteer being taken off their shift in the same unit of work, who the database still shows as holding it.
    /// </param>
    public static async Task<IReadOnlyList<Candidate>> RankAsync(
        RooPassportDbContext database,
        Posting posting,
        PostingTask task,
        Guid leaving,
        CancellationToken cancellationToken)
    {
        var postingId = posting.Id;
        var waiting = await database.Applications
            .Where(application => application.PostingId == postingId && application.UserId != leaving)
            .Where(application => !database.Shifts.Any(shift =>
                shift.PostingId == postingId && shift.UserId == application.UserId))
            .Where(application => !database.Departures.Any(departure =>
                departure.PostingId == postingId && departure.UserId == application.UserId))
            .Join(
                database.Users,
                application => application.UserId,
                user => user.Id,
                (application, user) => new
                {
                    user.Id,
                    user.Name,
                    application.TaskId,
                    AlsoTaskIds = application.AlsoTasks.Select(also => also.Id).ToList(),
                    SlotIds = application.Slots.Select(slot => slot.Id).ToList(),
                })
            .ToListAsync(cancellationToken);

        List<(Candidate Candidate, Ranked Rank)> eligible = [];
        foreach (var applicant in waiting)
        {
            var profile = await database.VolunteerProfiles
                .AsNoTracking()
                .SingleAsync(profile => profile.UserId == applicant.Id, cancellationToken);
            var metrics = Metrics.From(await VolunteerHistory.LoadAsync(database, applicant.Id, cancellationToken));
            var reason = Eligibility.IneligibleReason(
                task.Gate,
                posting.MlaiMembersOnly,
                profile.LeadExperience,
                profile.MlaiMember,
                metrics.Events);
            if (reason is not null)
            {
                continue;
            }

            bool Chose(PostingTask other) => applicant.TaskId == other.Id || applicant.AlsoTaskIds.Contains(other.Id);
            var offered = posting.Slots.Where(slot => applicant.SlotIds.Contains(slot.Id)).ToList();
            var scores = Scoring.CriterionScores(new Applicant(
                metrics,
                Preference(Chose, posting, task),
                HasSkill: profile.Skills.Contains(task.Skill),
                WindowsCovered: offered.Count,
                WindowsTotal: posting.Slots.Count,
                CoversMainWindow: offered.Any(slot => slot.IsMain),
                profile.DaysWaiting));
            var total = Scoring.MatchTotal(scores, posting.Weights);
            var prioritised = posting.PrioritiseFirstTimers && Eligibility.IsFirstTimer(metrics.Events);
            eligible.Add((
                new Candidate(applicant.Id, applicant.Name, total),
                new Ranked(applicant.Name, total, profile.DaysWaiting, prioritised)));
        }

        return [.. eligible.OrderBy(entry => entry.Rank, Ranking.Order).Select(entry => entry.Candidate)];
    }

    /// <summary>Every task the volunteer said they would take counts as chosen, not only the first one.</summary>
    private static Preference Preference(Func<PostingTask, bool> chose, Posting posting, PostingTask task)
    {
        if (chose(task))
        {
            return Domain.Preference.ThisTask;
        }

        return posting.Tasks.Any(other => other.RoleName == task.RoleName && chose(other))
            ? Domain.Preference.SameGroup
            : Domain.Preference.Other;
    }
}
