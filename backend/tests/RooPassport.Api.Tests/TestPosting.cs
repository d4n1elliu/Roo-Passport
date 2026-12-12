using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Tests;

/// <summary>
/// A posting made for one test, so what the test does to it cannot disturb another. It has one main window and one
/// one-seat task, which the listed volunteers have applied for.
/// </summary>
internal sealed record TestPosting(Guid Id, Guid TaskId, Guid SlotId, string EventName)
{
    public const string TaskTitle = "Floor support";
    public const int QuizQuestions = 2;

    public string Path => $"/api/postings/{Id}";

    /// <param name="date">Null for an event with no published date.</param>
    /// <param name="quiz">False for a task whose briefing has no questions.</param>
    public static async Task<TestPosting> CreateAsync(
        DatabaseApiFactory factory,
        DateOnly? date,
        IReadOnlyList<string> applicants,
        Gate gate = Gate.Open,
        bool quiz = true,
        bool prioritiseFirstTimers = false)
    {
        var posting = new Posting
        {
            CreatedAt = DateTimeOffset.UtcNow,
            EventName = $"Test event {Guid.NewGuid():N}",
            Host = "MLAI",
            Date = date,
            MeetTime = new TimeOnly(17, 15),
            Hours = 3.5,
            Weights = Weights.Default,
            PrioritiseFirstTimers = prioritiseFirstTimers,
            Slots = [new PostingSlot { Position = 0, Label = "Main event", StartTime = new(18, 0), EndTime = new(20, 30), IsMain = true }],
            Tasks =
            [
                new PostingTask
                {
                    Position = 0,
                    RoleName = "Floor",
                    Title = TaskTitle,
                    Summary = "Keep the room running.",
                    Skill = "Event operations",
                    Gate = gate,
                    Duties = ["Keep walkways clear."],
                    MeetingPlace = "Stage door",
                    Seats = 1,
                    Scenarios = quiz ? [.. Enumerable.Range(1, QuizQuestions).Select(Question)] : [],
                },
            ],
        };

        return await factory.DatabaseAsync(async database =>
        {
            database.Postings.Add(posting);
            var users = await database.Users.Where(user => applicants.Contains(user.Email)).ToListAsync();
            database.Applications.AddRange(users.Select(user => new Application
            {
                PostingId = posting.Id,
                UserId = user.Id,
                TaskId = posting.Tasks[0].Id,
                Slots = [posting.Slots[0]],
            }));
            await database.SaveChangesAsync();
            return new TestPosting(posting.Id, posting.Tasks[0].Id, posting.Slots[0].Id, posting.EventName);
        });
    }

    /// <summary>One of the demo's own postings and one of its tasks, for what depends on the demo data.</summary>
    public static Task<TestPosting> SeededAsync(DatabaseApiFactory factory, string eventName, string taskTitle) =>
        factory.DatabaseAsync(async database =>
        {
            var posting = await database.Postings
                .Include(posting => posting.Slots)
                .Include(posting => posting.Tasks)
                .SingleAsync(posting => posting.EventName == eventName);
            var task = posting.Tasks.Single(task => task.Title == taskTitle);
            return new TestPosting(posting.Id, task.Id, posting.Slots.Single(slot => slot.IsMain).Id, eventName);
        });

    /// <summary>Puts a volunteer on the task, as an organiser's offer would, and returns the shift's path.</summary>
    public Task<string> OfferAsync(
        DatabaseApiFactory factory,
        string email,
        ShiftStatus status = ShiftStatus.Offered,
        LateArrival? lateArrival = null) =>
        factory.DatabaseAsync(async database =>
        {
            var user = await database.Users.SingleAsync(user => user.Email == email);
            var shift = new Shift
            {
                PostingId = Id,
                TaskId = TaskId,
                UserId = user.Id,
                Status = status,
                OfferReason = "Chosen for the test · 80/100 match",
                Score = 80,
                LateArrival = lateArrival,
                Late = lateArrival is not null,
                PassCode = status == ShiftStatus.Offered ? null : $"VP-{Guid.NewGuid():N}"[..11].ToUpperInvariant(),
            };
            database.Shifts.Add(shift);
            await database.SaveChangesAsync();
            return $"/api/shifts/{shift.Id}";
        });

    /// <summary>The kinds of ledger entry a volunteer has for this posting's event, oldest first.</summary>
    public Task<List<LedgerKind>> LedgerOfAsync(DatabaseApiFactory factory, string email) =>
        factory.DatabaseAsync(database => database.LedgerEntries
            .Where(entry => entry.EventName == EventName)
            .Where(entry => database.Users.Any(user => user.Id == entry.UserId && user.Email == email))
            .OrderBy(entry => entry.Id)
            .Select(entry => entry.Kind)
            .ToListAsync());

    private static Scenario Question(int number) => new()
    {
        Prompt = $"Question {number}?",
        Options = ["Yes", "No"],
        Answer = 0,
        Coaching = "Yes is right.",
    };
}
