using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace RooPassport.Api.Tests;

public sealed class PostingsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private static readonly string[] SeededPostings =
    [
        "Community AI Night",
        "AI Skills Workshop",
        "AI Engineer Sydney 2026",
        "Sydney Festival",
        "Vivid Sydney",
        "City2Surf",
    ];

    private Task<HttpClient> Volunteer(string email = DatabaseApiFactory.Maya) => factory.SignInAsync(email);

    private Task<HttpClient> Organiser() => factory.SignInAsync(DatabaseApiFactory.Priya);

    private static async Task<string> IdOf(HttpClient client, string eventName)
    {
        var postings = await JsonAssert.ReadAsync(await client.GetAsync("/api/postings"));
        return postings.EnumerateArray().Single(posting => posting.Text("eventName") == eventName).Text("id")
            ?? throw new InvalidOperationException("The posting has no id.");
    }

    private static JsonObject NewPosting(string eventName) => new()
    {
        ["eventName"] = eventName,
        ["host"] = "MLAI",
        ["date"] = "2027-02-20",
        ["meetTime"] = "08:30",
        ["startTime"] = "09:30",
        ["endTime"] = "13:00",
        ["setupStartTime"] = "08:45",
        ["packdownEndTime"] = "13:45",
        ["roles"] = new JsonArray(NewRole("Welcome desk", saveAsTemplate: false)),
        ["weights"] = new JsonObject
        {
            ["reliability"] = 30,
            ["experience"] = 20,
            ["fit"] = 20,
            ["availability"] = 15,
            ["briefing"] = 5,
            ["fairness"] = 10,
        },
        ["prioritiseFirstTimers"] = true,
        ["mlaiMembersOnly"] = false,
    };

    private static JsonObject NewRole(string name, bool saveAsTemplate, string meetingPlace = "Front door") => new()
    {
        ["name"] = name,
        ["meetingPlace"] = meetingPlace,
        ["saveAsTemplate"] = saveAsTemplate,
        ["tasks"] = new JsonArray(new JsonObject
        {
            ["title"] = "  Greeter ",
            ["summary"] = "Welcome people as they arrive.",
            ["skill"] = "Guest welcome",
            ["gate"] = "first-timer",
            ["seats"] = 2,
            ["duties"] = new JsonArray("Say hello.", "Point to the lifts."),
        }),
    };

    [Theory]
    [InlineData(DatabaseApiFactory.Maya)]
    [InlineData(DatabaseApiFactory.Priya)]
    public async Task Any_signed_in_user_can_list_the_postings_in_the_order_they_were_created(string email)
    {
        var client = await factory.SignInAsync(email);

        var postings = await JsonAssert.ReadAsync(await client.GetAsync("/api/postings"));

        Assert.Equal(SeededPostings, postings.Strings("eventName").Take(SeededPostings.Length));
        Assert.All(postings.Strings("id"), id => Assert.True(Guid.TryParse(id, out _)));
    }

    [Fact]
    public async Task Listing_the_postings_needs_a_signed_in_user()
    {
        await JsonAssert.ProblemAsync(await factory.CreateClient().GetAsync("/api/postings"), HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task A_volunteer_sees_a_posting_with_its_windows_and_tasks()
    {
        var client = await Volunteer();

        var posting = await JsonAssert.ReadAsync(
            await client.GetAsync($"/api/postings/{await IdOf(client, "Community AI Night")}"));

        Assert.Equal("Community AI Night", posting.Text("eventName"));
        Assert.Equal("MLAI", posting.Text("host"));
        var date = DateOnly.FromDateTime(posting.GetProperty("date").GetDateTime());
        Assert.Equal(DayOfWeek.Thursday, date.DayOfWeek);
        Assert.True(date > DateOnly.FromDateTime(DateTime.UtcNow));
        Assert.Equal(JsonValueKind.Null, posting.GetProperty("listingUrl").ValueKind);
        Assert.Equal("17:15", posting.Text("meetTime"));
        Assert.Equal(4, posting.GetProperty("hours").GetDouble());
        Assert.False(posting.GetProperty("prioritiseFirstTimers").GetBoolean());
        Assert.False(posting.GetProperty("mlaiMembersOnly").GetBoolean());

        var slots = posting.GetProperty("slots");
        Assert.Equal(["Setup", "Main event", "Pack-down"], slots.Strings("label"));
        Assert.Equal(["17:00", "18:00", "20:30"], slots.Strings("startTime"));
        Assert.Equal(["18:00", "20:30", "21:00"], slots.Strings("endTime"));
        Assert.Equal([false, true, false], slots.EnumerateArray().Select(slot => slot.GetProperty("isMain").GetBoolean()));

        var tasks = posting.GetProperty("tasks");
        Assert.Equal(["Check-in lead", "Check-in buddy", "Event floor support"], tasks.Strings("title"));
        Assert.Equal(["Check-in", "Check-in", "Floor"], tasks.Strings("roleName"));
        Assert.Equal(["lead-experience", "first-timer", "open"], tasks.Strings("gate"));
        Assert.Equal([1, 1, 3], tasks.EnumerateArray().Select(task => task.GetProperty("applicantCount").GetInt32()));
        Assert.All(tasks.EnumerateArray(), task =>
        {
            Assert.Equal(1, task.GetProperty("seats").GetInt32());
            Assert.Equal(0, task.GetProperty("seatsFilled").GetInt32());
            Assert.Equal(3, task.GetProperty("duties").GetArrayLength());
        });
        Assert.Equal("Front desk, Level 2 foyer", tasks[0].Text("meetingPlace"));
    }

    [Fact]
    public async Task Each_volunteer_is_told_which_tasks_they_cannot_take()
    {
        var maya = await Volunteer(DatabaseApiFactory.Maya);
        var alex = await Volunteer(DatabaseApiFactory.Alex);
        var path = $"/api/postings/{await IdOf(maya, "Community AI Night")}";

        var forNewcomer = (await JsonAssert.ReadAsync(await maya.GetAsync(path))).GetProperty("tasks");
        var forLead = (await JsonAssert.ReadAsync(await alex.GetAsync(path))).GetProperty("tasks");

        Assert.Equal(["Needs lead experience", null, null], forNewcomer.Strings("ineligibleReason"));
        Assert.Equal([null, "Newcomer place", null], forLead.Strings("ineligibleReason"));
    }

    [Fact]
    public async Task A_posting_is_for_volunteers_only()
    {
        var organiser = await Organiser();

        var response = await organiser.GetAsync($"/api/postings/{await IdOf(organiser, "Community AI Night")}");

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Forbidden);
    }

    [Theory]
    [InlineData("0197a5d2-0000-7000-8000-000000000000")]
    [InlineData("ai-night")]
    public async Task An_unknown_posting_is_not_found(string postingId)
    {
        var client = await Volunteer();

        await JsonAssert.ProblemAsync(await client.GetAsync($"/api/postings/{postingId}"), HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task An_organiser_opens_a_posting_and_volunteers_then_see_it()
    {
        var organiser = await Organiser();

        var summary = await JsonAssert.ReadAsync(
            await organiser.PostAsJsonAsync("/api/postings", NewPosting("Summer Showcase")),
            HttpStatusCode.Created);

        Assert.Equal("Summer Showcase", summary.Text("eventName"));
        var volunteer = await Volunteer();
        var listed = await JsonAssert.ReadAsync(await volunteer.GetAsync("/api/postings"));
        Assert.Contains("Summer Showcase", listed.Strings("eventName").Skip(SeededPostings.Length));

        var posting = await JsonAssert.ReadAsync(await volunteer.GetAsync($"/api/postings/{summary.Text("id")}"));
        Assert.Equal("2027-02-20", posting.Text("date"));
        Assert.Equal("08:30", posting.Text("meetTime"));
        Assert.Equal(5, posting.GetProperty("hours").GetDouble());
        Assert.True(posting.GetProperty("prioritiseFirstTimers").GetBoolean());
        Assert.Equal(["Setup", "Main event", "Pack-down"], posting.GetProperty("slots").Strings("label"));
        Assert.Equal(["08:45", "09:30", "13:00"], posting.GetProperty("slots").Strings("startTime"));
        Assert.Equal(["09:30", "13:00", "13:45"], posting.GetProperty("slots").Strings("endTime"));
        var task = Assert.Single(posting.GetProperty("tasks").EnumerateArray());
        Assert.Equal("Greeter", task.Text("title"));
        Assert.Equal("Welcome desk", task.Text("roleName"));
        Assert.Equal("Front door", task.Text("meetingPlace"));
        Assert.Equal("first-timer", task.Text("gate"));
        Assert.Equal(2, task.GetProperty("seats").GetInt32());
        Assert.Equal(["Say hello.", "Point to the lifts."], task.GetProperty("duties").EnumerateArray().Select(d => d.GetString()));
    }

    [Fact]
    public async Task A_posting_without_setup_or_pack_down_has_the_main_window_only()
    {
        var organiser = await Organiser();
        var request = NewPosting("Lunchtime Talk");
        request.Remove("setupStartTime");
        request.Remove("packdownEndTime");
        request["startTime"] = "12:00";
        request["endTime"] = "13:15";

        var summary = await JsonAssert.ReadAsync(
            await organiser.PostAsJsonAsync("/api/postings", request),
            HttpStatusCode.Created);

        var volunteer = await Volunteer();
        var posting = await JsonAssert.ReadAsync(await volunteer.GetAsync($"/api/postings/{summary.Text("id")}"));
        Assert.Equal(["Main event"], posting.GetProperty("slots").Strings("label"));
        Assert.Equal(1.5, posting.GetProperty("hours").GetDouble());
    }

    [Fact]
    public async Task A_role_saved_as_a_template_replaces_the_one_with_the_same_name()
    {
        var organiser = await Organiser();
        var request = NewPosting("Template Night");
        request["roles"] = new JsonArray(NewRole("check-in", saveAsTemplate: true, meetingPlace: "Side entrance"));

        await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync("/api/postings", request), HttpStatusCode.Created);

        var templates = await JsonAssert.ReadAsync(await organiser.GetAsync("/api/role-templates"));
        var checkIn = Assert.Single(
            templates.EnumerateArray(),
            template => "check-in".Equals(template.Text("name"), StringComparison.OrdinalIgnoreCase));
        Assert.Equal("Side entrance", checkIn.Text("meetingPlace"));
        Assert.Equal(["Greeter"], checkIn.GetProperty("tasks").Strings("title"));
        Assert.Contains("Floor", templates.Strings("name"));
    }

    public static TheoryData<string, JsonNode?> InvalidChanges => new()
    {
        { "eventName", "   " },
        { "eventName", new string('a', 81) },
        { "host", null },
        { "date", null },
        { "date", "20 February" },
        { "meetTime", "8.30am" },
        { "endTime", "09:30" },
        { "setupStartTime", "09:30" },
        { "packdownEndTime", "13:00" },
        { "roles", new JsonArray() },
        { "roles", new JsonArray(new JsonObject { ["name"] = "Desk", ["meetingPlace"] = "Door", ["tasks"] = new JsonArray() }) },
        { "weights", null },
        { "weights", new JsonObject { ["reliability"] = 51 } },
    };

    [Theory]
    [MemberData(nameof(InvalidChanges))]
    public async Task A_posting_with_something_missing_or_out_of_range_is_refused(string field, JsonNode? value)
    {
        var organiser = await Organiser();
        var request = NewPosting("Not Valid");
        request[field] = value?.DeepClone();

        var response = await organiser.PostAsJsonAsync("/api/postings", request);

        await JsonAssert.ProblemAsync(response, HttpStatusCode.BadRequest);
        Assert.DoesNotContain("Not Valid", (await JsonAssert.ReadAsync(await organiser.GetAsync("/api/postings"))).Strings("eventName"));
    }

    public static TheoryData<string, JsonNode?> InvalidTaskChanges => new()
    {
        { "title", "" },
        { "summary", new string('a', 241) },
        { "skill", null },
        { "gate", "anyone" },
        { "gate", 1 },
        { "seats", 0 },
        { "seats", 51 },
        { "duties", new JsonArray() },
        { "duties", new JsonArray("Fine.", "  ") },
    };

    [Theory]
    [MemberData(nameof(InvalidTaskChanges))]
    public async Task A_posting_with_a_task_that_is_not_valid_is_refused(string field, JsonNode? value)
    {
        var organiser = await Organiser();
        var request = NewPosting("Not Valid");
        var role = NewRole("Desk", saveAsTemplate: true);
        role["tasks"]?[0]?.AsObject().Remove(field);
        role["tasks"]?[0]?.AsObject().Add(field, value?.DeepClone());
        request["roles"] = new JsonArray(role);

        var response = await organiser.PostAsJsonAsync("/api/postings", request);

        await JsonAssert.ProblemAsync(response, HttpStatusCode.BadRequest);
        Assert.DoesNotContain("Desk", (await JsonAssert.ReadAsync(await organiser.GetAsync("/api/role-templates"))).Strings("name"));
    }

    [Fact]
    public async Task A_body_that_is_not_json_is_refused()
    {
        var organiser = await Organiser();
        using var body = new StringContent("{not json", Encoding.UTF8, "application/json");

        var response = await organiser.PostAsync("/api/postings", body);

        await JsonAssert.ProblemAsync(response, HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Only_an_organiser_can_open_a_posting()
    {
        var volunteer = await Volunteer();

        var response = await volunteer.PostAsJsonAsync("/api/postings", NewPosting("Not Allowed"));

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Forbidden);
    }
}
