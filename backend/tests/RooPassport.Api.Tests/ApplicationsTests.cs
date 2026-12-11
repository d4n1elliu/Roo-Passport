using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace RooPassport.Api.Tests;

public sealed class ApplicationsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Lead = "Check-in lead";
    private const string Buddy = "Check-in buddy";
    private const string Floor = "Event floor support";

    private static readonly DateOnly FarAhead = new(2099, 1, 1);

    /// <summary>A seeded posting as a volunteer reads it, with ids looked up by title and label.</summary>
    private sealed record Seeded(string Path, JsonElement Posting)
    {
        public string? Task(string title) =>
            Posting.GetProperty("tasks").EnumerateArray().Single(task => task.Text("title") == title).Text("id");

        public string? Slot(string label) =>
            Posting.GetProperty("slots").EnumerateArray().Single(slot => slot.Text("label") == label).Text("id");
    }

    private static async Task<Seeded> SeededAsync(HttpClient volunteer, string eventName)
    {
        var postings = await JsonAssert.ReadAsync(await volunteer.GetAsync("/api/postings"));
        var id = postings.EnumerateArray().Single(posting => posting.Text("eventName") == eventName).Text("id");
        var path = $"/api/postings/{id}";
        return new Seeded(path, await JsonAssert.ReadAsync(await volunteer.GetAsync(path)));
    }

    [Fact]
    public async Task A_volunteer_who_has_not_applied_has_nothing_at_the_posting()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var seeded = await SeededAsync(maya, "Community AI Night");

        var participation = await JsonAssert.ReadAsync(await maya.GetAsync($"{seeded.Path}/participation"));

        Assert.Equal(JsonValueKind.Null, participation.GetProperty("application").ValueKind);
        Assert.Equal(JsonValueKind.Null, participation.GetProperty("shift").ValueKind);
        Assert.False(participation.GetProperty("released").GetBoolean());
        Assert.False(participation.GetProperty("noShow").GetBoolean());
    }

    [Fact]
    public async Task An_applicant_sees_their_application()
    {
        var alex = await factory.SignInAsync(DatabaseApiFactory.Alex);
        var seeded = await SeededAsync(alex, "Community AI Night");

        var participation = await JsonAssert.ReadAsync(await alex.GetAsync($"{seeded.Path}/participation"));

        var application = participation.GetProperty("application");
        Assert.Equal(seeded.Task(Lead), application.Text("taskId"));
        Assert.Equal([seeded.Task(Floor)], application.GetProperty("alsoTaskIds").EnumerateArray().Select(id => id.GetString()));
        Assert.Equal(
            [seeded.Slot("Setup"), seeded.Slot("Main event"), seeded.Slot("Pack-down")],
            application.GetProperty("slotIds").EnumerateArray().Select(id => id.GetString()));
    }

    [Fact]
    public async Task Applying_stores_the_choices_in_the_postings_own_order()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var seeded = await SeededAsync(maya, "AI Skills Workshop");

        var response = await maya.PostAsJsonAsync($"{seeded.Path}/applications", new
        {
            taskId = seeded.Task(Buddy),
            // The first choice sent again as an extra is dropped.
            alsoTaskIds = new[] { seeded.Task(Floor), seeded.Task(Buddy) },
            slotIds = new[] { seeded.Slot("Pack-down"), seeded.Slot("Main event") },
            briefingAcknowledged = true,
        });

        var application = await JsonAssert.ReadAsync(response, HttpStatusCode.Created);
        Assert.Equal(seeded.Task(Buddy), application.Text("taskId"));
        Assert.Equal([seeded.Task(Floor)], application.GetProperty("alsoTaskIds").EnumerateArray().Select(id => id.GetString()));
        Assert.Equal(
            [seeded.Slot("Main event"), seeded.Slot("Pack-down")],
            application.GetProperty("slotIds").EnumerateArray().Select(id => id.GetString()));

        var participation = await JsonAssert.ReadAsync(await maya.GetAsync($"{seeded.Path}/participation"));
        Assert.Equal(application.GetRawText(), participation.GetProperty("application").GetRawText());
        var after = await SeededAsync(maya, "AI Skills Workshop");
        Assert.Equal(
            [1, 2, 3],
            after.Posting.GetProperty("tasks").EnumerateArray().Select(task => task.GetProperty("applicantCount").GetInt32()));
    }

    [Fact]
    public async Task Applying_twice_is_refused()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [DatabaseApiFactory.Maya]);

        var response = await maya.PostAsJsonAsync($"{posting.Path}/applications", Application(posting));

        var problem = await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Equal("You have already applied for this event.", problem.Text("detail"));
    }

    [Fact]
    public async Task Applying_for_a_task_the_volunteer_cannot_take_is_refused()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var seeded = await SeededAsync(maya, "Sydney Festival");

        var asFirstChoice = await maya.PostAsJsonAsync($"{seeded.Path}/applications", new
        {
            taskId = seeded.Task(Lead),
            alsoTaskIds = Array.Empty<string>(),
            slotIds = new[] { seeded.Slot("Main event") },
            briefingAcknowledged = true,
        });
        var asExtra = await maya.PostAsJsonAsync($"{seeded.Path}/applications", new
        {
            taskId = seeded.Task(Buddy),
            alsoTaskIds = new[] { seeded.Task(Lead) },
            slotIds = new[] { seeded.Slot("Main event") },
            briefingAcknowledged = true,
        });

        Assert.Equal("Needs lead experience.", (await JsonAssert.ProblemAsync(asFirstChoice, HttpStatusCode.Conflict)).Text("detail"));
        await JsonAssert.ProblemAsync(asExtra, HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task An_application_that_is_incomplete_is_refused()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);
        var path = $"{posting.Path}/applications";
        var (taskId, slotId) = (posting.TaskId, posting.SlotId);

        var notAcknowledged = new { taskId, alsoTaskIds = Array.Empty<Guid>(), slotIds = new[] { slotId }, briefingAcknowledged = false };
        var noTimes = new { taskId, alsoTaskIds = Array.Empty<Guid>(), slotIds = Array.Empty<Guid>(), briefingAcknowledged = true };
        var noTask = new { alsoTaskIds = Array.Empty<Guid>(), slotIds = new[] { slotId }, briefingAcknowledged = true };

        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, notAcknowledged), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, noTimes), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, noTask), HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task An_application_for_a_task_or_time_of_another_posting_is_not_found()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);
        var other = await TestPosting.CreateAsync(factory, FarAhead, []);
        var path = $"{posting.Path}/applications";
        var none = Array.Empty<Guid>();

        var otherTask = new { taskId = other.TaskId, alsoTaskIds = none, slotIds = new[] { posting.SlotId }, briefingAcknowledged = true };
        var otherExtra = new { taskId = posting.TaskId, alsoTaskIds = new[] { other.TaskId }, slotIds = new[] { posting.SlotId }, briefingAcknowledged = true };
        var otherTime = new { taskId = posting.TaskId, alsoTaskIds = none, slotIds = new[] { posting.SlotId, other.SlotId }, briefingAcknowledged = true };

        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, otherTask), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, otherExtra), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, otherTime), HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Withdrawing_removes_the_application_and_can_be_repeated()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [DatabaseApiFactory.Maya, DatabaseApiFactory.Aria]);

        var first = await maya.DeleteAsync($"{posting.Path}/applications/mine");
        var second = await maya.DeleteAsync($"{posting.Path}/applications/mine");

        Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, second.StatusCode);
        var participation = await JsonAssert.ReadAsync(await maya.GetAsync($"{posting.Path}/participation"));
        Assert.Equal(JsonValueKind.Null, participation.GetProperty("application").ValueKind);
        var aria = await factory.SignInAsync(DatabaseApiFactory.Aria);
        var others = await JsonAssert.ReadAsync(await aria.GetAsync($"{posting.Path}/participation"));
        Assert.Equal(JsonValueKind.Object, others.GetProperty("application").ValueKind);

        var again = await maya.PostAsJsonAsync($"{posting.Path}/applications", Application(posting));
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
    }

    [Fact]
    public async Task Applications_are_for_volunteers_only()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);

        await JsonAssert.ProblemAsync(await organiser.GetAsync($"{posting.Path}/participation"), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync($"{posting.Path}/applications", Application(posting)),
            HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.DeleteAsync($"{posting.Path}/applications/mine"), HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task An_unknown_posting_is_not_found()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);
        const string unknown = "/api/postings/0197a5d2-0000-7000-8000-000000000000";

        await JsonAssert.ProblemAsync(await maya.GetAsync($"{unknown}/participation"), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await maya.PostAsJsonAsync($"{unknown}/applications", Application(posting)),
            HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.DeleteAsync($"{unknown}/applications/mine"), HttpStatusCode.NotFound);
    }

    private static object Application(TestPosting posting) => new
    {
        taskId = posting.TaskId,
        alsoTaskIds = Array.Empty<Guid>(),
        slotIds = new[] { posting.SlotId },
        briefingAcknowledged = true,
    };
}
