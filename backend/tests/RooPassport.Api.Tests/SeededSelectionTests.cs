using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace RooPassport.Api.Tests;

/// <summary>
/// The organiser's view of the demo's own postings. The expected names, scores and reasons are what the frontend's
/// mock answers for the same starting data, so the two stay interchangeable.
/// </summary>
public sealed class SeededSelectionTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Lead = "Check-in lead";
    private const string Buddy = "Check-in buddy";
    private const string Floor = "Event floor support";
    private const int Decimals = 4;

    private Task<HttpClient> Organiser() => factory.SignInAsync(DatabaseApiFactory.Priya);

    private static IEnumerable<int> Numbers(JsonElement array, string property) =>
        array.EnumerateArray().Select(item => item.GetProperty(property).GetInt32());

    private static IEnumerable<string?> Texts(JsonElement array) => array.EnumerateArray().Select(item => item.GetString());

    private static List<string?> Kinds(JsonElement rows) =>
        [.. rows.EnumerateArray().Select(row => row.GetProperty("standing").Text("kind"))];

    [Fact]
    public async Task The_leaderboard_ranks_each_applicant_against_the_task_they_chose()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", Buddy);

        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));

        Assert.Equal(["Alex Chen", "Aria Wilson", "Ellie Martin", "Jordan Lee", "Sam Nguyen"], rows.Strings("name"));
        Assert.Equal([1, 2, 3, 4, 5], Numbers(rows, "rank"));
        Assert.Equal([92, 88, 77, 62, 50], Numbers(rows, "total"));
        Assert.Equal([6, 15, 21, 9, 12], Numbers(rows, "daysWaiting"));
        Assert.Equal([Lead, Floor, Floor, Floor, Buddy], rows.EnumerateArray().Select(row => row.GetProperty("scoredTask").Text("title")));
        Assert.Equal([Lead, Floor, Floor, Floor, Buddy], rows.EnumerateArray().Select(row => row.GetProperty("chosenTask").Text("title")));
        Assert.Equal(["consistent", "consistent", "consistent", "building", "new"], rows.Strings("reliability"));
        Assert.All(rows.EnumerateArray(), row =>
        {
            Assert.True(Guid.TryParse(row.Text("volunteerId"), out _));
            Assert.False(row.GetProperty("prioritised").GetBoolean());
            // A standing carries only the fields its kind has.
            Assert.Equal(["kind"], row.GetProperty("standing").EnumerateObject().Select(property => property.Name));
            Assert.Equal("can-offer", row.GetProperty("standing").Text("kind"));
        });

        var alex = rows[0];
        Assert.Equal([Floor], alex.GetProperty("alsoTasks").Strings("title"));
        Assert.Equal([Lead, Floor], alex.GetProperty("eligibleTasks").Strings("title"));
        Assert.Equal(["Setup", "Main event", "Pack-down"], Texts(alex.GetProperty("slotLabels")));
        Assert.Equal(["Guest welcome", "Event operations", "Team coordination"], Texts(alex.GetProperty("verifiedSkills")));
        Assert.Equal(5, alex.GetProperty("history").GetArrayLength());
        Assert.Equal("LLM Study Group", alex.GetProperty("history")[0].Text("eventName"));
        Assert.Equal(Lead, alex.GetProperty("history")[0].Text("taskTitle"));

        var aria = rows[1].GetProperty("scores");
        Assert.Equal(0.9375, aria.GetProperty("reliability").GetDouble(), Decimals);
        Assert.Equal(0.8, aria.GetProperty("experience").GetDouble(), Decimals);
        Assert.Equal(1, aria.GetProperty("fit").GetDouble(), Decimals);
        Assert.Equal(1, aria.GetProperty("availability").GetDouble(), Decimals);
        Assert.Equal(0.8333, aria.GetProperty("briefing").GetDouble(), Decimals);
        Assert.Equal(0.5, aria.GetProperty("fairness").GetDouble(), Decimals);
        Assert.Equal(0.6667, rows[2].GetProperty("scores").GetProperty("availability").GetDouble(), Decimals);
        Assert.Equal(["Main event", "Pack-down"], Texts(rows[2].GetProperty("slotLabels")));

        var jordan = rows[3].GetProperty("metrics");
        Assert.Equal(2, jordan.GetProperty("events").GetInt32());
        Assert.Equal(4, jordan.GetProperty("hours").GetDouble());
        Assert.Equal(5, jordan.GetProperty("committed").GetInt32());
        Assert.Equal(2, jordan.GetProperty("attended").GetInt32());
        Assert.Equal(1, jordan.GetProperty("released").GetInt32());
        Assert.Equal(2, jordan.GetProperty("noShows").GetInt32());
        Assert.Equal(0.4, jordan.GetProperty("showUp").GetDouble(), Decimals);
        Assert.Equal(0.5, jordan.GetProperty("punctuality").GetDouble(), Decimals);
        Assert.Equal(0.3333, jordan.GetProperty("briefingAverage").GetDouble(), Decimals);

        var sam = rows[4];
        Assert.Equal(JsonValueKind.Null, sam.GetProperty("metrics").GetProperty("showUp").ValueKind);
        Assert.Equal(JsonValueKind.Null, sam.GetProperty("metrics").GetProperty("punctuality").ValueKind);
        Assert.Equal(JsonValueKind.Null, sam.GetProperty("metrics").GetProperty("briefingAverage").ValueKind);
        Assert.Equal(0, sam.GetProperty("history").GetArrayLength());
        Assert.Equal(0, sam.GetProperty("verifiedSkills").GetArrayLength());
        Assert.Equal([Buddy, Floor], sam.GetProperty("eligibleTasks").Strings("title"));
    }

    [Fact]
    public async Task The_leaderboard_can_score_everyone_against_one_task()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", Buddy);

        var rows = await JsonAssert.ReadAsync(
            await organiser.GetAsync($"{posting.Path}/leaderboard?scoreAgainst={posting.TaskId}"));

        // Sam and Jordan tie on 50, and Sam has waited longer.
        Assert.Equal(["Alex Chen", "Aria Wilson", "Ellie Martin", "Sam Nguyen", "Jordan Lee"], rows.Strings("name"));
        Assert.Equal([86, 68, 57, 50, 50], Numbers(rows, "total"));
        Assert.All(rows.EnumerateArray(), row => Assert.Equal(Buddy, row.GetProperty("scoredTask").Text("title")));
        Assert.Equal(["ineligible", "ineligible", "ineligible", "can-offer", "ineligible"], Kinds(rows));
        Assert.Equal("Newcomer place", rows[0].GetProperty("standing").Text("reason"));
        Assert.Equal(0.7, rows[0].GetProperty("scores").GetProperty("fit").GetDouble(), Decimals);
        Assert.Equal(Lead, rows[0].GetProperty("chosenTask").Text("title"));
    }

    [Fact]
    public async Task Scoring_against_a_task_of_another_posting_is_not_found()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", Buddy);
        var other = await TestPosting.SeededAsync(factory, "City2Surf", Buddy);

        var response = await organiser.GetAsync($"{posting.Path}/leaderboard?scoreAgainst={other.TaskId}");

        await JsonAssert.ProblemAsync(response, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task The_roster_lists_who_could_be_offered_each_open_task()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", Buddy);

        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));

        Assert.Equal(posting.Id.ToString(), roster.Text("postingId"));
        Assert.Equal("Community AI Night", roster.Text("eventName"));
        var date = DateOnly.FromDateTime(roster.GetProperty("date").GetDateTime());
        Assert.Equal(DayOfWeek.Thursday, date.DayOfWeek);
        Assert.True(date > DateOnly.FromDateTime(DateTime.UtcNow));
        Assert.Equal(5, roster.GetProperty("applicantCount").GetInt32());
        Assert.False(roster.GetProperty("prioritiseFirstTimers").GetBoolean());
        Assert.False(roster.GetProperty("mlaiMembersOnly").GetBoolean());

        var tasks = roster.GetProperty("tasks");
        Assert.Equal([Lead, Buddy, Floor], tasks.Strings("title"));
        Assert.Equal(["lead-experience", "first-timer", "open"], tasks.Strings("gate"));
        Assert.All(tasks.EnumerateArray(), task =>
        {
            Assert.Equal(1, task.GetProperty("seats").GetInt32());
            Assert.Equal(0, task.GetProperty("shifts").GetArrayLength());
        });
        static string[] Candidates(JsonElement task) =>
        [
            .. task.GetProperty("candidates").EnumerateArray().Select(candidate =>
                $"{candidate.Text("name")} {candidate.GetProperty("total").GetInt32()} {candidate.GetProperty("chosen").GetBoolean()}"),
        ];
        Assert.Equal(["Alex Chen 92 True"], Candidates(tasks[0]));
        Assert.Equal(["Sam Nguyen 50 True"], Candidates(tasks[1]));
        Assert.Equal(
            ["Aria Wilson 88 True", "Alex Chen 84 True", "Ellie Martin 77 True", "Jordan Lee 62 True", "Sam Nguyen 30 False"],
            Candidates(tasks[2]));
        Assert.Equal(0, tasks[0].GetProperty("invitable").GetArrayLength());
        Assert.Equal(["Maya Patel"], tasks[1].GetProperty("invitable").Strings("name"));
        Assert.Equal(["Maya Patel"], tasks[2].GetProperty("invitable").Strings("name"));
        Assert.True(Guid.TryParse(tasks[2].GetProperty("invitable")[0].Text("volunteerId"), out _));
    }

    [Fact]
    public async Task Suggested_offers_fill_every_open_seat_without_offering_anyone_two_shifts()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Vivid Sydney", Buddy);

        var first = await JsonAssert.ReadAsync(await organiser.PostAsync($"{posting.Path}/offers/suggested", null));
        var second = await JsonAssert.ReadAsync(await organiser.PostAsync($"{posting.Path}/offers/suggested", null));

        var offers = first.GetProperty("offers");
        Assert.Equal([Lead, Buddy, Floor], offers.Strings("taskTitle"));
        Assert.Equal(["Alex Chen", "Sam Nguyen", "Aria Wilson"], offers.Strings("volunteerName"));
        Assert.Equal([92, 50, 88], Numbers(offers, "score"));
        Assert.Equal(0, second.GetProperty("offers").GetArrayLength());

        var tasks = (await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"))).GetProperty("tasks");
        Assert.All(tasks.EnumerateArray(), task =>
        {
            Assert.Equal(0, task.GetProperty("candidates").GetArrayLength());
            Assert.Equal(0, task.GetProperty("invitable").GetArrayLength());
        });
        var shift = Assert.Single(tasks[2].GetProperty("shifts").EnumerateArray());
        Assert.Equal("Aria Wilson", shift.Text("volunteerName"));
        Assert.Equal("offered", shift.Text("status"));
        Assert.Equal("Top of the leaderboard for this task · 88/100 match", shift.Text("offerReason"));
        Assert.False(shift.GetProperty("late").GetBoolean());
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("lateArrival").ValueKind);

        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));
        Assert.Equal(["has-shift", "has-shift", "task-filled", "task-filled", "has-shift"], Kinds(rows));
        Assert.Equal(Floor, rows[1].GetProperty("standing").Text("taskTitle"));
        Assert.Equal("offered", rows[1].GetProperty("standing").Text("status"));
    }

    [Fact]
    public async Task An_offer_outside_the_applicants_own_choices_says_so()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "Sydney Festival", Floor);
        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));
        var sam = rows.EnumerateArray().Single(row => row.Text("name") == "Sam Nguyen").Text("volunteerId");

        var offer = await JsonAssert.ReadAsync(
            await organiser.PostAsJsonAsync($"{posting.Path}/offers", new { taskId = posting.TaskId, volunteerId = sam }),
            HttpStatusCode.Created);

        Assert.Equal(Floor, offer.Text("taskTitle"));
        Assert.Equal("Sam Nguyen", offer.Text("volunteerName"));
        Assert.Equal(30, offer.GetProperty("score").GetInt32());
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));
        Assert.Equal(
            "Chosen by the organiser, outside their task choices · 30/100 match",
            roster.GetProperty("tasks")[2].GetProperty("shifts")[0].Text("offerReason"));
    }

    [Fact]
    public async Task A_scanned_passport_shows_what_the_volunteer_could_take()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "City2Surf", Buddy);

        var preview = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/intake/vp-id-0428"));

        Assert.Equal("VP-ID-0428", preview.Text("passportCode"));
        Assert.Equal("Maya Patel", preview.Text("name"));
        Assert.False(preview.GetProperty("returning").GetBoolean());
        Assert.Equal("new", preview.Text("reliability"));
        Assert.Equal([Lead, Buddy, Floor], preview.GetProperty("tasks").Strings("title"));
        Assert.Equal(["Needs lead experience", null, null], preview.GetProperty("tasks").Strings("ineligibleReason"));
        Assert.Equal(["Setup", "Main event", "Pack-down"], preview.GetProperty("slots").Strings("label"));
        Assert.Equal(
            [false, true, false],
            preview.GetProperty("slots").EnumerateArray().Select(slot => slot.GetProperty("isMain").GetBoolean()));
        Assert.Equal(posting.SlotId.ToString(), preview.GetProperty("slots")[1].Text("id"));
    }

    [Fact]
    public async Task A_volunteer_already_on_the_list_cannot_be_scanned_in_again()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.SeededAsync(factory, "City2Surf", Buddy);

        var response = await organiser.GetAsync($"{posting.Path}/intake/VP-ID-0107");

        var problem = await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Equal("Alex Chen is already on this event's applicant list.", problem.Text("detail"));
    }
}
