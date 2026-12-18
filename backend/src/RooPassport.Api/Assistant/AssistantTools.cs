using System.ComponentModel;
using System.Globalization;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;

using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Assistant;

/// <summary>
/// What the model may look up while answering one volunteer. Every lookup is tied to that volunteer here, so
/// nothing the model is told to ask for can reach another person's record.
/// </summary>
internal sealed class AssistantTools(RooPassportDbContext database, Guid userId, CancellationToken cancellationToken)
{
    private const string DateFormat = "d MMMM yyyy";
    private const string TimeFormat = "h:mm tt";

    public IList<AITool> All =>
    [
        AIFunctionFactory.Create(GetMyPassportAsync, "my_passport"),
        AIFunctionFactory.Create(ListMyShiftsAsync, "my_shifts"),
        AIFunctionFactory.Create(ListEventsAsync, "events"),
    ];

    [Description("The volunteer's points, tier, hours, reliability, skills and progress towards each badge.")]
    private async Task<object> GetMyPassportAsync()
    {
        var kinds = await database.LedgerEntries
            .Where(entry => entry.UserId == userId)
            .OrderBy(entry => entry.Id)
            .Select(entry => entry.Kind)
            .ToListAsync(cancellationToken);
        var briefings = await database.BriefingScores
            .Where(score => score.UserId == userId)
            .Select(score => new BriefingResult(score.Score, score.OutOf))
            .ToListAsync(cancellationToken);
        var records = await database.ShiftRecords
            .Where(record => record.UserId == userId)
            .OrderBy(record => record.Id)
            .Select(record => new { record.EventName, record.TaskTitle, record.Hours, record.Skill })
            .ToListAsync(cancellationToken);
        var metrics = Metrics.From(await VolunteerHistory.LoadAsync(database, userId, cancellationToken));

        var points = Ledger.BalanceOf(kinds);
        var progress = Badges.Progress(kinds, briefings);
        var next = Points.NextTierFor(points);
        return new
        {
            Points = points,
            Tier = Points.TierFor(points)?.Name ?? "None yet",
            NextTier = next?.Name ?? "Already at the top tier",
            PointsToNextTier = next is null ? 0 : next.At - points,
            Hours = records.Sum(record => record.Hours),
            Reliability = Reliability.TierFor(metrics.Attended, metrics.OnTime, metrics.NoShows).ToString(),
            VerifiedShifts = records.Select(record => $"{record.TaskTitle} at {record.EventName}"),
            VerifiedSkills = records.Select(record => record.Skill).Distinct(),
            Badges = Enum.GetValues<BadgeId>().Select(id => new
            {
                PassportText.Badges[id].Name,
                HowToEarn = PassportText.Badges[id].How,
                Earned = progress[id] == Badges.Goals[id],
                Progress = $"{progress[id]} of {Badges.Goals[id]}",
            }),
        };
    }

    [Description("The shifts this volunteer has been offered or holds: event, date, meeting time and place, duties and status.")]
    private async Task<object> ListMyShiftsAsync()
    {
        var shifts = await (
            from shift in database.Shifts
            where shift.UserId == userId
            join task in database.PostingTasks on shift.TaskId equals task.Id
            join posting in database.Postings on shift.PostingId equals posting.Id
            orderby posting.CreatedAt
            select new { shift.Status, shift.Late, posting.EventName, posting.Date, posting.MeetTime, posting.Hours, task })
            .ToListAsync(cancellationToken);

        return shifts.Select(shift => new
        {
            Event = shift.EventName,
            Date = Day(shift.Date),
            MeetingTime = Time(shift.MeetTime),
            shift.Hours,
            Task = shift.task.Title,
            shift.task.MeetingPlace,
            shift.task.Duties,
            Status = shift.Status.ToString(),
            FlaggedRunningLate = shift.Late,
        });
    }

    [Description("Every event open to volunteers, with its date, times and tasks, and whether this volunteer can take each task.")]
    private async Task<object> ListEventsAsync()
    {
        var postings = await database.Postings
            .AsNoTracking()
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .OrderBy(posting => posting.CreatedAt)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
        var seatsFilled = await database.Shifts
            .GroupBy(shift => shift.TaskId)
            .Select(sameTask => new { TaskId = sameTask.Key, Count = sameTask.Count() })
            .ToDictionaryAsync(counted => counted.TaskId, counted => counted.Count, cancellationToken);
        var volunteer = await database.VolunteerProfiles
            .Where(profile => profile.UserId == userId)
            .Select(profile => new { profile.LeadExperience, profile.MlaiMember })
            .SingleAsync(cancellationToken);
        var verifiedShifts = Metrics.From(await VolunteerHistory.LoadAsync(database, userId, cancellationToken)).Events;

        return postings.Select(posting => new
        {
            Event = posting.EventName,
            posting.Host,
            Date = Day(posting.Date),
            MeetingTime = Time(posting.MeetTime),
            Times = posting.Slots.Select(slot => $"{slot.Label}: {Time(slot.StartTime)} to {Time(slot.EndTime)}"),
            Tasks = posting.Tasks.Select(task => new
            {
                task.Title,
                task.Summary,
                task.MeetingPlace,
                SeatsLeft = task.Seats - seatsFilled.GetValueOrDefault(task.Id),
                CannotTakeBecause = Eligibility.IneligibleReason(
                    task.Gate,
                    posting.MlaiMembersOnly,
                    volunteer.LeadExperience,
                    volunteer.MlaiMember,
                    verifiedShifts),
            }),
        });
    }

    private static string Day(DateOnly? date) =>
        date?.ToString(DateFormat, CultureInfo.InvariantCulture) ?? "See the organiser's own listing";

    private static string Time(TimeOnly time) => time.ToString(TimeFormat, CultureInfo.InvariantCulture);
}
