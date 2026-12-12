using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

/// <summary>
/// One posting with everyone who could hold a place at it: who applied, who holds a shift, who has left, and how
/// well each volunteer matches each task. Offers and departures made here are added to the database but not saved,
/// and later answers take them into account, so several can be made before the caller saves them together.
/// </summary>
internal sealed class SelectionBoard
{
    private const string ReplacementReason = "Next on the waitlist after a release";

    private readonly RooPassportDbContext _database;
    private readonly Dictionary<Guid, BoardVolunteer> _volunteers;
    private readonly Dictionary<Guid, BoardApplication> _applications;
    private readonly List<Shift> _shifts;
    private readonly Dictionary<Guid, bool> _noShowByLeaver;

    private SelectionBoard(
        RooPassportDbContext database,
        Posting posting,
        Dictionary<Guid, BoardVolunteer> volunteers,
        Dictionary<Guid, BoardApplication> applications,
        List<Shift> shifts,
        Dictionary<Guid, bool> noShowByLeaver)
    {
        _database = database;
        Posting = posting;
        _volunteers = volunteers;
        _applications = applications;
        _shifts = shifts;
        _noShowByLeaver = noShowByLeaver;
    }

    public Posting Posting { get; }

    /// <summary>Filled seats, in the order they were offered.</summary>
    public IReadOnlyList<Shift> Shifts => _shifts;

    public int ApplicantCount => _applications.Count;

    /// <param name="posting">Loaded with its slots and tasks.</param>
    public static async Task<SelectionBoard> LoadAsync(
        RooPassportDbContext database,
        Posting posting,
        CancellationToken cancellationToken)
    {
        var histories = await VolunteerHistory.LoadAllAsync(database, cancellationToken);
        var people = await database.VolunteerProfiles
            .Join(
                database.Users,
                profile => profile.UserId,
                user => user.Id,
                (profile, user) => new
                {
                    user.Id,
                    user.Name,
                    profile.MemberNo,
                    profile.DaysWaiting,
                    profile.LeadExperience,
                    profile.MlaiMember,
                    profile.Skills,
                })
            .ToListAsync(cancellationToken);
        var applications = await database.Applications
            .Where(application => application.PostingId == posting.Id)
            .Select(application => new
            {
                application.UserId,
                application.TaskId,
                AlsoTaskIds = application.AlsoTasks.Select(also => also.Id).ToList(),
                SlotIds = application.Slots.Select(slot => slot.Id).ToList(),
            })
            .ToListAsync(cancellationToken);
        var shifts = await database.Shifts
            .Where(shift => shift.PostingId == posting.Id)
            .OrderBy(shift => shift.Id)
            .ToListAsync(cancellationToken);
        var departures = await database.Departures
            .Where(departure => departure.PostingId == posting.Id)
            .ToDictionaryAsync(departure => departure.UserId, departure => departure.NoShow, cancellationToken);

        return new SelectionBoard(
            database,
            posting,
            people.ToDictionary(person => person.Id, person => new BoardVolunteer(
                person.Id,
                person.Name,
                person.MemberNo,
                person.DaysWaiting,
                person.LeadExperience,
                person.MlaiMember,
                person.Skills,
                Metrics.From(histories[person.Id]))),
            applications.ToDictionary(
                application => application.UserId,
                application => new BoardApplication(application.TaskId, application.AlsoTaskIds, application.SlotIds)),
            shifts,
            departures);
    }

    public BoardVolunteer Volunteer(Guid userId) => _volunteers[userId];

    public BoardVolunteer? FindVolunteer(Func<BoardVolunteer, bool> matches) => _volunteers.Values.FirstOrDefault(matches);

    public BoardApplication? ApplicationOf(BoardVolunteer volunteer) => _applications.GetValueOrDefault(volunteer.Id);

    public Shift? ShiftOf(BoardVolunteer volunteer) => _shifts.Find(shift => shift.UserId == volunteer.Id);

    /// <summary>True once the volunteer has left a shift here, whether they released it or missed it.</summary>
    public bool HasLeft(BoardVolunteer volunteer) => _noShowByLeaver.ContainsKey(volunteer.Id);

    public bool WasNoShow(BoardVolunteer volunteer) => _noShowByLeaver.GetValueOrDefault(volunteer.Id);

    /// <summary>Those who left, by name: no-shows when asked for, otherwise those who released their spot.</summary>
    public IReadOnlyList<string> NamesOfLeavers(bool noShow) =>
    [
        .. _noShowByLeaver
            .Where(leaver => leaver.Value == noShow)
            .Select(leaver => _volunteers[leaver.Key].Name)
            .Order(StringComparer.InvariantCulture),
    ];

    public bool HasOpenSeat(PostingTask task) => _shifts.Count(shift => shift.TaskId == task.Id) < task.Seats;

    public string? IneligibleReason(BoardVolunteer volunteer, PostingTask task) => Eligibility.IneligibleReason(
        task.Gate,
        Posting.MlaiMembersOnly,
        volunteer.LeadExperience,
        volunteer.MlaiMember,
        volunteer.Metrics.Events);

    public Scored Score(BoardVolunteer volunteer, PostingTask task)
    {
        var application = ApplicationOf(volunteer);
        var offered = Posting.Slots.Where(slot => application?.SlotIds.Contains(slot.Id) ?? false).ToList();
        var scores = Scoring.CriterionScores(new Applicant(
            volunteer.Metrics,
            Preference(application, task),
            HasSkill: volunteer.Skills.Contains(task.Skill),
            WindowsCovered: offered.Count,
            WindowsTotal: Posting.Slots.Count,
            CoversMainWindow: offered.Any(slot => slot.IsMain),
            volunteer.DaysWaiting));
        var prioritised = Posting.PrioritiseFirstTimers && Eligibility.IsFirstTimer(volunteer.Metrics.Events);
        return new Scored(volunteer, Scoring.MatchTotal(scores, Posting.Weights), scores, prioritised);
    }

    /// <summary>Every applicant, best match first. Pass a task to score everyone against it.</summary>
    public IReadOnlyList<(Scored Scored, PostingTask Task, PostingTask Chosen, BoardApplication Application)> RankApplicants(
        PostingTask? scoreAgainst) =>
    [
        .. _applications
            .Select(entry =>
            {
                var chosen = Posting.Tasks.Single(task => task.Id == entry.Value.TaskId);
                var task = scoreAgainst ?? chosen;
                return (Scored: Score(_volunteers[entry.Key], task), Task: task, Chosen: chosen, Application: entry.Value);
            })
            .OrderBy(row => row.Scored.Rank, Ranking.Order),
    ];

    /// <summary>Applicants who could be offered this task right now, best match first.</summary>
    public IReadOnlyList<Scored> Candidates(PostingTask task) =>
    [
        .. _volunteers.Values
            .Where(volunteer => ApplicationOf(volunteer) is not null && CanBeOffered(volunteer, task))
            .Select(volunteer => Score(volunteer, task))
            .OrderBy(scored => scored.Rank, Ranking.Order),
    ];

    /// <summary>Volunteers who have not applied here but could be invited to this task directly, by name.</summary>
    public IReadOnlyList<BoardVolunteer> Invitable(PostingTask task) =>
    [
        .. _volunteers.Values
            .Where(volunteer => ApplicationOf(volunteer) is null && CanBeOffered(volunteer, task))
            .OrderBy(volunteer => volunteer.Name, StringComparer.InvariantCulture),
    ];

    /// <summary>Records what a volunteer asked for, for the caller to save.</summary>
    public void Apply(BoardVolunteer volunteer, PostingTask first, IReadOnlyList<PostingTask> others, IReadOnlyList<PostingSlot> slots)
    {
        _database.Applications.Add(new Application
        {
            PostingId = Posting.Id,
            UserId = volunteer.Id,
            TaskId = first.Id,
            AlsoTasks = [.. others],
            Slots = [.. slots],
        });
        _applications[volunteer.Id] = new BoardApplication(
            first.Id,
            [.. others.Select(task => task.Id)],
            [.. slots.Select(slot => slot.Id)]);
    }

    /// <summary>Offers the task to a volunteer, stamping the reason with their current match score.</summary>
    public Shift Offer(PostingTask task, BoardVolunteer volunteer, string why)
    {
        var total = Score(volunteer, task).Total;
        var shift = new Shift
        {
            PostingId = Posting.Id,
            TaskId = task.Id,
            UserId = volunteer.Id,
            Status = ShiftStatus.Offered,
            OfferReason = $"{why} · {total}/100 match",
            Score = total,
        };
        _database.Shifts.Add(shift);
        _shifts.Add(shift);
        return shift;
    }

    /// <summary>
    /// Takes a volunteer off their shift and offers the place to the next eligible applicant, by the same ranking
    /// as any other offer.
    /// </summary>
    /// <param name="noShow">True when the volunteer missed the shift, false when the place was released.</param>
    /// <returns>The name of the applicant now offered the place, or null when nobody eligible is waiting.</returns>
    public string? HandOn(Shift shift, bool noShow)
    {
        _database.Shifts.Remove(shift);
        _shifts.Remove(shift);
        _database.Departures.Add(new Departure { PostingId = Posting.Id, UserId = shift.UserId, NoShow = noShow });
        _noShowByLeaver[shift.UserId] = noShow;

        var task = Posting.Tasks.Single(task => task.Id == shift.TaskId);
        // Ranked after the departure is recorded, so the leaver is out of the pool.
        if (Candidates(task) is not [var next, ..])
        {
            return null;
        }

        Offer(task, next.Volunteer, ReplacementReason);
        return next.Volunteer.Name;
    }

    private bool CanBeOffered(BoardVolunteer volunteer, PostingTask task) =>
        !HasLeft(volunteer) && ShiftOf(volunteer) is null && IneligibleReason(volunteer, task) is null;

    private Preference Preference(BoardApplication? application, PostingTask task)
    {
        if (application is null)
        {
            return Domain.Preference.Other;
        }

        if (application.Chose(task.Id))
        {
            return Domain.Preference.ThisTask;
        }

        return Posting.Tasks.Any(other => other.RoleName == task.RoleName && application.Chose(other.Id))
            ? Domain.Preference.SameGroup
            : Domain.Preference.Other;
    }
}
