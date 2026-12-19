using System.Globalization;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>The postings the demo starts with: every one offers the same three tasks, one seat each.</summary>
internal static class DemoPostings
{
    private const string AiNightCheckIn = "Front desk, Level 2 foyer";
    private const string AiNightFloor = "Main hall, by the stage door";

    // The two MLAI events are fictional, so they are dated from the day the demo is loaded. Fixed dates would
    // pass, and withdrawing from a shift at a past event counts as a late release.
    private const int AiNightDaysAhead = 14;
    private const int WorkshopDaysAhead = 42;

    private static Window[] Events(DateOnly today) =>
    [
        new("Community AI Night", "MLAI", Upcoming(today, AiNightDaysAhead, DayOfWeek.Thursday), null, "17:15",
            AiNightCheckIn, AiNightFloor, 4, "17:00", "18:00", "20:30", "21:00"),
        new("AI Skills Workshop", "MLAI", Upcoming(today, WorkshopDaysAhead, DayOfWeek.Saturday), null, "09:00",
            "Ground floor reception", "Workshop room B", 5, "08:45", "09:30", "13:00", "13:45"),
        new("AI Engineer Sydney 2026", "Web Directions", new DateOnly(2026, 12, 7),
            "https://webdirections.org/ai-engineer/", "07:45", "Practice registration desk",
            "Practice information desk", 2, "07:45", "08:00", "09:45", "10:00", DemoRelay.AiEngineerSydney()),
        new("Sydney Festival", "Sydney Festival", null, "https://www.sydneyfestival.org.au/", "16:30",
            "Volunteer tent, venue entrance", "Audience foyer", 5, "16:15", "17:30", "20:30", "21:15"),
        new("Vivid Sydney", "Vivid Sydney", null, "https://www.vividsydney.com/", "17:00",
            "Volunteer hub, information booth", "Light walk, marshal point 3", 5, "16:45", "18:00", "21:00", "21:45"),
        new("City2Surf", "City2Surf", null, "https://city2surf.com.au/", "06:00", "Bib collection marquee",
            "Start-line corral C", 6, "05:45", "07:00", "11:00", "11:45"),
    ];

    /// <summary>
    /// Each posting is created a second after the one before, to keep their order, and all of them before
    /// <paramref name="now"/>, so a posting opened straight after seeding still lists last.
    /// </summary>
    public static Posting[] Create(DateTimeOffset now)
    {
        var events = Events(DateOnly.FromDateTime(now.UtcDateTime));
        return [.. events.Select((window, index) => ToPosting(window, now.AddSeconds(index - events.Length)))];
    }

    /// <summary>The demo's roles as templates, as if an organiser had saved them from Community AI Night.</summary>
    public static RoleTemplate[] CreateTemplates() =>
    [
        ToTemplate(DemoTask.CheckIn, AiNightCheckIn),
        ToTemplate(DemoTask.FloorRole, AiNightFloor),
    ];

    /// <summary>Everyone except Maya has already applied to every posting, so the organiser view starts populated.</summary>
    public static Application[] CreateApplications(Posting posting, IReadOnlyDictionary<string, User> people)
    {
        var (lead, buddy, floor) = (posting.Tasks[0], posting.Tasks[1], posting.Tasks[2]);
        var (setup, main, packdown) = (posting.Slots[0], posting.Slots[1], posting.Slots[2]);

        Application Apply(string person, PostingTask task, PostingTask[] alsoTasks, PostingSlot[] slots) => new()
        {
            PostingId = posting.Id,
            UserId = people[person].Id,
            TaskId = task.Id,
            AlsoTasks = [.. alsoTasks],
            Slots = [.. slots],
        };

        return
        [
            Apply(DemoPeople.Alex, lead, [floor], [setup, main, packdown]),
            Apply(DemoPeople.Sam, buddy, [], [main]),
            Apply(DemoPeople.Ellie, floor, [], [main, packdown]),
            Apply(DemoPeople.Jordan, floor, [], [setup, main, packdown]),
            Apply(DemoPeople.Aria, floor, [], [setup, main, packdown]),
        ];
    }

    /// <summary>The first <paramref name="day"/> that is at least <paramref name="daysAhead"/> days away.</summary>
    private static DateOnly Upcoming(DateOnly today, int daysAhead, DayOfWeek day)
    {
        var earliest = today.AddDays(daysAhead);
        return earliest.AddDays((day - earliest.DayOfWeek + 7) % 7);
    }

    private static Posting ToPosting(Window window, DateTimeOffset createdAt) => new()
    {
        CreatedAt = createdAt,
        EventName = window.Name,
        Host = window.Host,
        Date = window.Date,
        ListingUrl = window.ListingUrl is null ? null : new Uri(window.ListingUrl),
        MeetTime = TimeOnly.Parse(window.MeetTime, CultureInfo.InvariantCulture),
        Hours = window.Hours,
        Weights = Weights.Default,
        PublishedRelay = window.Relay,
        Slots =
        [
            Slot(0, "Setup", window.SetupStart, window.MainStart, isMain: false),
            Slot(1, "Main event", window.MainStart, window.MainEnd, isMain: true),
            Slot(2, "Pack-down", window.MainEnd, window.PackdownEnd, isMain: false),
        ],
        Tasks =
        [
            .. DemoTask.All.Select((task, position) => new PostingTask
            {
                Position = position,
                RoleName = task.RoleName,
                Title = task.Title,
                Summary = task.Summary,
                Skill = task.Skill,
                Gate = task.Gate,
                Duties = [.. task.Duties],
                MeetingPlace = task.RoleName == DemoTask.CheckIn ? window.CheckIn : window.Floor,
                Seats = 1,
                Scenarios = task.CreateScenarios(),
            }),
        ],
    };

    private static PostingSlot Slot(int position, string label, string start, string end, bool isMain) => new()
    {
        Position = position,
        Label = label,
        StartTime = TimeOnly.Parse(start, CultureInfo.InvariantCulture),
        EndTime = TimeOnly.Parse(end, CultureInfo.InvariantCulture),
        IsMain = isMain,
    };

    private static RoleTemplate ToTemplate(string roleName, string meetingPlace) => new()
    {
        Name = roleName,
        MeetingPlace = meetingPlace,
        Tasks =
        [
            .. DemoTask.All.Where(task => task.RoleName == roleName).Select((task, position) => new RoleTemplateTask
            {
                Position = position,
                Title = task.Title,
                Summary = task.Summary,
                Skill = task.Skill,
                Gate = task.Gate,
                Seats = 1,
                Duties = [.. task.Duties],
            }),
        ],
    };

    /// <summary>
    /// One demo event. Setup runs until the main event starts and pack-down starts when it ends, so four times
    /// give the three windows. Times are 24-hour and local to the venue.
    /// </summary>
    private sealed record Window(
        string Name,
        string Host,
        DateOnly? Date,
        string? ListingUrl,
        string MeetTime,
        string CheckIn,
        string Floor,
        double Hours,
        string SetupStart,
        string MainStart,
        string MainEnd,
        string PackdownEnd,
        PublishedRelay? Relay = null);
}
