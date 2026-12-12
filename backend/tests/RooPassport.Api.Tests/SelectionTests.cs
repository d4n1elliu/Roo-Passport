using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Tests;

/// <summary>What an organiser does at a posting: offers, intake at the desk, check-in and the event's numbers.</summary>
public sealed class SelectionTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Maya = DatabaseApiFactory.Maya;
    private const string Sam = DatabaseApiFactory.Sam;
    private const string Ellie = DatabaseApiFactory.Ellie;
    private const string Aria = DatabaseApiFactory.Aria;
    private const string Jordan = DatabaseApiFactory.Jordan;
    private const string MayasPassport = "VP-ID-0428";
    private const string UnknownId = "0197a5d2-0000-7000-8000-000000000000";

    private static readonly DateOnly FarAhead = new(2099, 1, 1);

    private Task<HttpClient> Organiser() => factory.SignInAsync(DatabaseApiFactory.Priya);

    private async Task<JsonElement> ParticipationAsync(TestPosting posting, string email)
    {
        var client = await factory.SignInAsync(email);
        return await JsonAssert.ReadAsync(await client.GetAsync($"{posting.Path}/participation"));
    }

    /// <summary>The id of a volunteer as the organiser sees it: from the roster's candidates and invitable lists.</summary>
    private static async Task<string?> VolunteerIdAsync(HttpClient organiser, TestPosting posting, string name)
    {
        var task = (await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"))).GetProperty("tasks")[0];
        return task.GetProperty("candidates").EnumerateArray()
            .Concat(task.GetProperty("invitable").EnumerateArray())
            .Single(volunteer => volunteer.Text("name") == name)
            .Text("volunteerId");
    }

    private static async Task<HttpResponseMessage> OfferAsync(HttpClient organiser, TestPosting posting, string name) =>
        await organiser.PostAsJsonAsync($"{posting.Path}/offers", new
        {
            taskId = posting.TaskId,
            volunteerId = await VolunteerIdAsync(organiser, posting, name),
        });

    [Fact]
    public async Task Offering_the_top_applicant_fills_the_seat()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Jordan, Aria]);
        var jordan = await VolunteerIdAsync(organiser, posting, "Jordan Lee");

        var offer = await JsonAssert.ReadAsync(await OfferAsync(organiser, posting, "Aria Wilson"), HttpStatusCode.Created);

        Assert.Equal(TestPosting.TaskTitle, offer.Text("taskTitle"));
        Assert.Equal("Aria Wilson", offer.Text("volunteerName"));
        var score = offer.GetProperty("score").GetInt32();
        var shift = (await ParticipationAsync(posting, Aria)).GetProperty("shift");
        Assert.Equal("offered", shift.Text("status"));
        Assert.Equal($"Top of the leaderboard for this task · {score}/100 match", shift.Text("offerReason"));

        var full = await organiser.PostAsJsonAsync($"{posting.Path}/offers", new { taskId = posting.TaskId, volunteerId = jordan });
        var problem = await JsonAssert.ProblemAsync(full, HttpStatusCode.Conflict);
        Assert.Equal($"Jordan Lee can no longer be offered {TestPosting.TaskTitle}.", problem.Text("detail"));

        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));
        Assert.Equal(["Aria Wilson", "Jordan Lee"], rows.Strings("name"));
        Assert.Equal("has-shift", rows[0].GetProperty("standing").Text("kind"));
        Assert.Equal(TestPosting.TaskTitle, rows[0].GetProperty("standing").Text("taskTitle"));
        Assert.Equal("offered", rows[0].GetProperty("standing").Text("status"));
        Assert.Equal("task-filled", rows[1].GetProperty("standing").Text("kind"));
    }

    [Fact]
    public async Task Offering_an_applicant_further_down_says_the_organiser_chose_them()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Jordan, Aria]);

        await JsonAssert.ReadAsync(await OfferAsync(organiser, posting, "Jordan Lee"), HttpStatusCode.Created);

        var reason = (await ParticipationAsync(posting, Jordan)).GetProperty("shift").Text("offerReason");
        Assert.StartsWith("Chosen by the organiser from the leaderboard · ", reason, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_volunteer_who_has_not_applied_can_be_invited_directly()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);

        await JsonAssert.ReadAsync(await OfferAsync(organiser, posting, "Maya Patel"), HttpStatusCode.Created);

        var mine = await ParticipationAsync(posting, Maya);
        Assert.Equal(JsonValueKind.Null, mine.GetProperty("application").ValueKind);
        Assert.StartsWith("Direct invitation from the organiser · ", mine.GetProperty("shift").Text("offerReason"), StringComparison.Ordinal);
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));
        Assert.Equal(1, roster.GetProperty("applicantCount").GetInt32());
    }

    [Fact]
    public async Task First_timers_come_first_when_the_posting_says_so()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Aria, Sam], prioritiseFirstTimers: true);

        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));

        Assert.Equal(["Sam Nguyen", "Aria Wilson"], rows.Strings("name"));
        Assert.Equal([true, false], rows.EnumerateArray().Select(row => row.GetProperty("prioritised").GetBoolean()));
        Assert.True(rows[0].GetProperty("total").GetInt32() < rows[1].GetProperty("total").GetInt32());
        Assert.True(roster.GetProperty("prioritiseFirstTimers").GetBoolean());
        Assert.Equal(["Sam Nguyen", "Aria Wilson"], roster.GetProperty("tasks")[0].GetProperty("candidates").Strings("name"));
    }

    [Fact]
    public async Task An_offer_must_name_a_task_and_a_volunteer_of_this_posting()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);
        var other = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);
        var aria = await VolunteerIdAsync(organiser, posting, "Aria Wilson");
        var path = $"{posting.Path}/offers";
        var organiserId = (await JsonAssert.ReadAsync(await organiser.GetAsync("/api/auth/session"))).Text("id");

        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { taskId = posting.TaskId }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { volunteerId = aria }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync(path, new { taskId = other.TaskId, volunteerId = aria }),
            HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync(path, new { taskId = posting.TaskId, volunteerId = UnknownId }),
            HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync(path, new { taskId = posting.TaskId, volunteerId = organiserId }),
            HttpStatusCode.NotFound);
        Assert.Equal(JsonValueKind.Null, (await ParticipationAsync(posting, Aria)).GetProperty("shift").ValueKind);
    }

    [Fact]
    public async Task A_volunteer_who_left_cannot_be_offered_a_place_again()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var mayaId = await VolunteerIdAsync(organiser, posting, "Maya Patel");
        await maya.PostAsync($"{await posting.OfferAsync(factory, Maya)}/release", null);

        var response = await organiser.PostAsJsonAsync($"{posting.Path}/offers", new { taskId = posting.TaskId, volunteerId = mayaId });

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));
        Assert.Equal("released", Assert.Single(rows.EnumerateArray()).GetProperty("standing").Text("kind"));
    }

    [Fact]
    public async Task A_shift_runs_from_offer_to_briefing_to_check_in_to_verification()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Ellie]);
        var ellie = await factory.SignInAsync(Ellie);
        var ellieId = await VolunteerIdAsync(organiser, posting, "Ellie Martin");

        await JsonAssert.ReadAsync(await OfferAsync(organiser, posting, "Ellie Martin"), HttpStatusCode.Created);
        var offered = (await ParticipationAsync(posting, Ellie)).GetProperty("shift");
        var shiftPath = $"/api/shifts/{offered.Text("id")}";
        var confirmed = await JsonAssert.ReadAsync(await ellie.PostAsJsonAsync($"{shiftPath}/briefing", new { score = 1 }));
        var passCode = confirmed.Text("passCode") ?? string.Empty;

        var checkIn = await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync(
            $"{posting.Path}/check-ins",
            new { passCode = $"  {passCode.ToLowerInvariant()} " }));

        Assert.Equal("Ellie Martin", checkIn.Text("volunteerName"));
        Assert.Equal(TestPosting.TaskTitle, checkIn.Text("taskTitle"));
        Assert.Equal("checked-in", (await ParticipationAsync(posting, Ellie)).GetProperty("shift").Text("status"));
        var again = await organiser.PostAsJsonAsync($"{posting.Path}/check-ins", new { passCode });
        Assert.Equal("Ellie Martin is already checked in.", (await JsonAssert.ProblemAsync(again, HttpStatusCode.Conflict)).Text("detail"));

        await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync(
            $"{shiftPath}/verification",
            new { onTime = true, mentored = false, feedback = true }));

        var metrics = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/metrics"));
        Assert.Equal(1, metrics.GetProperty("applicants").GetInt32());
        Assert.Equal(1, metrics.GetProperty("seats").GetInt32());
        Assert.Equal(1, metrics.GetProperty("seatsFilled").GetInt32());
        Assert.Equal(1, metrics.GetProperty("confirmed").GetInt32());
        Assert.Equal(1, metrics.GetProperty("checkedIn").GetInt32());
        Assert.Equal(1, metrics.GetProperty("verified").GetInt32());
        Assert.Equal(3.5, metrics.GetProperty("hours").GetDouble());
        Assert.Equal(35, metrics.GetProperty("points").GetInt32());
        Assert.Equal(0, metrics.GetProperty("released").GetArrayLength());
        Assert.Equal(0, metrics.GetProperty("noShows").GetArrayLength());
        var activity = Assert.Single(metrics.GetProperty("volunteers").EnumerateArray());
        Assert.Equal(ellieId, activity.Text("volunteerId"));
        Assert.Equal("Ellie Martin", activity.Text("name"));
        Assert.Equal(TestPosting.TaskTitle, activity.Text("taskTitle"));
        Assert.Equal("verified", activity.Text("status"));
        Assert.False(activity.GetProperty("late").GetBoolean());
        Assert.Equal(1, activity.GetProperty("briefing").GetProperty("score").GetInt32());
        Assert.Equal(TestPosting.QuizQuestions, activity.GetProperty("briefing").GetProperty("outOf").GetInt32());
        var verified = activity.GetProperty("verified");
        Assert.Equal(3.5, verified.GetProperty("hours").GetDouble());
        Assert.Equal(35, verified.GetProperty("points").GetInt32());
        Assert.True(verified.GetProperty("onTime").GetBoolean());
        Assert.False(verified.GetProperty("mentored").GetBoolean());
        Assert.True(verified.GetProperty("feedback").GetBoolean());
    }

    [Fact]
    public async Task The_events_numbers_count_each_stage_and_name_who_left()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya, Sam]);
        var maya = await factory.SignInAsync(Maya);
        await organiser.PostAsJsonAsync(
            $"{await posting.OfferAsync(factory, Sam, ShiftStatus.Confirmed)}/removal",
            new { reason = "no-show" });
        // Sam's place went to Maya, the only other applicant, who now declines it.
        var offered = (await ParticipationAsync(posting, Maya)).GetProperty("shift");
        await maya.PostAsync($"/api/shifts/{offered.Text("id")}/release", null);

        var metrics = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/metrics"));
        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/leaderboard"));

        Assert.Equal(2, metrics.GetProperty("applicants").GetInt32());
        Assert.Equal(0, metrics.GetProperty("seatsFilled").GetInt32());
        Assert.Equal(0, metrics.GetProperty("confirmed").GetInt32());
        Assert.Equal(0, metrics.GetProperty("hours").GetDouble());
        Assert.Equal(0, metrics.GetProperty("volunteers").GetArrayLength());
        Assert.Equal(["Maya Patel"], metrics.GetProperty("released").EnumerateArray().Select(name => name.GetString()));
        Assert.Equal(["Sam Nguyen"], metrics.GetProperty("noShows").EnumerateArray().Select(name => name.GetString()));
        var standings = rows.EnumerateArray().ToDictionary(row => row.Text("name") ?? string.Empty, row => row.GetProperty("standing").Text("kind"));
        Assert.Equal("released", standings["Maya Patel"]);
        Assert.Equal("no-show", standings["Sam Nguyen"]);
    }

    [Fact]
    public async Task A_shift_that_is_only_offered_counts_as_filled_but_not_confirmed()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);
        await posting.OfferAsync(factory, Aria, lateArrival: LateArrival.Asked);

        var metrics = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/metrics"));
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));

        Assert.Equal(1, metrics.GetProperty("seatsFilled").GetInt32());
        Assert.Equal(0, metrics.GetProperty("confirmed").GetInt32());
        var activity = metrics.GetProperty("volunteers")[0];
        Assert.True(activity.GetProperty("late").GetBoolean());
        Assert.Equal(JsonValueKind.Null, activity.GetProperty("briefing").ValueKind);
        Assert.Equal(JsonValueKind.Null, activity.GetProperty("verified").ValueKind);
        var shift = roster.GetProperty("tasks")[0].GetProperty("shifts")[0];
        Assert.Equal("Aria Wilson", shift.Text("volunteerName"));
        Assert.Equal("asked", shift.Text("lateArrival"));
        Assert.True(shift.GetProperty("late").GetBoolean());
    }

    [Fact]
    public async Task A_pass_must_be_for_this_event()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);
        var other = await TestPosting.CreateAsync(factory, FarAhead, [Aria]);
        await other.OfferAsync(factory, Aria, ShiftStatus.Confirmed);
        var elsewhere = await factory.DatabaseAsync(database =>
            Task.FromResult(database.Shifts.Single(shift => shift.PostingId == other.Id).PassCode));
        var path = $"{posting.Path}/check-ins";

        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { passCode = elsewhere }), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { passCode = "VP-00000000" }), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { passCode = "   " }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(path, new { }), HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task A_scanned_volunteer_is_added_to_the_applicants()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);

        var result = await JsonAssert.ReadAsync(
            await organiser.PostAsJsonAsync($"{posting.Path}/intake", new
            {
                passportCode = " vp-id-0428 ",
                taskIds = new[] { posting.TaskId },
                slotIds = new[] { posting.SlotId },
            }),
            HttpStatusCode.Created);

        Assert.Equal("Maya Patel", result.Text("volunteerName"));
        var application = (await ParticipationAsync(posting, Maya)).GetProperty("application");
        Assert.Equal(posting.TaskId.ToString(), application.Text("taskId"));
        Assert.Equal(0, application.GetProperty("alsoTaskIds").GetArrayLength());
        Assert.Equal([posting.SlotId.ToString()], application.GetProperty("slotIds").EnumerateArray().Select(id => id.GetString()));
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));
        Assert.Equal(["Maya Patel"], roster.GetProperty("tasks")[0].GetProperty("candidates").Strings("name"));

        var again = await organiser.GetAsync($"{posting.Path}/intake/{MayasPassport}");
        var problem = await JsonAssert.ProblemAsync(again, HttpStatusCode.Conflict);
        Assert.Equal("Maya Patel is already on this event's applicant list.", problem.Text("detail"));
    }

    [Fact]
    public async Task The_first_scanned_task_in_the_postings_order_becomes_the_first_choice()
    {
        var organiser = await Organiser();
        var buddy = await TestPosting.SeededAsync(factory, "Sydney Festival", "Check-in buddy");
        var floor = await TestPosting.SeededAsync(factory, "Sydney Festival", "Event floor support");

        var response = await organiser.PostAsJsonAsync($"{buddy.Path}/intake", new
        {
            passportCode = MayasPassport,
            taskIds = new[] { floor.TaskId, buddy.TaskId },
            slotIds = new[] { buddy.SlotId },
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var application = (await ParticipationAsync(buddy, Maya)).GetProperty("application");
        Assert.Equal(buddy.TaskId.ToString(), application.Text("taskId"));
        Assert.Equal([floor.TaskId.ToString()], application.GetProperty("alsoTaskIds").EnumerateArray().Select(id => id.GetString()));
    }

    [Fact]
    public async Task Intake_refuses_what_an_application_would()
    {
        var organiser = await Organiser();
        var open = await TestPosting.CreateAsync(factory, FarAhead, []);
        var leadOnly = await TestPosting.CreateAsync(factory, FarAhead, [], Gate.LeadExperience);
        static object Body(TestPosting posting, string passportCode = MayasPassport) =>
            new { passportCode, taskIds = new[] { posting.TaskId }, slotIds = new[] { posting.SlotId } };

        var ineligible = await organiser.PostAsJsonAsync($"{leadOnly.Path}/intake", Body(leadOnly));
        Assert.Equal("Needs lead experience.", (await JsonAssert.ProblemAsync(ineligible, HttpStatusCode.Conflict)).Text("detail"));
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{open.Path}/intake", Body(leadOnly)), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{open.Path}/intake", Body(open, "VP-ID-9999")), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.GetAsync($"{open.Path}/intake/VP-ID-9999"), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync($"{open.Path}/intake", new { passportCode = MayasPassport, taskIds = Array.Empty<Guid>(), slotIds = new[] { open.SlotId } }),
            HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync($"{open.Path}/intake", new { taskIds = new[] { open.TaskId }, slotIds = new[] { open.SlotId } }),
            HttpStatusCode.BadRequest);
        Assert.Equal(JsonValueKind.Null, (await ParticipationAsync(open, Maya)).GetProperty("application").ValueKind);
    }

    [Fact]
    public async Task A_volunteer_who_left_cannot_be_scanned_in()
    {
        var organiser = await Organiser();
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);
        var maya = await factory.SignInAsync(Maya);
        await maya.PostAsync($"{await posting.OfferAsync(factory, Maya)}/release", null);

        var response = await organiser.GetAsync($"{posting.Path}/intake/{MayasPassport}");

        var problem = await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Equal("Maya Patel released their spot at this event.", problem.Text("detail"));
    }

    public static TheoryData<string, string> Endpoints => new()
    {
        { "GET", "roster" },
        { "GET", "leaderboard" },
        { "GET", "metrics" },
        { "POST", "offers" },
        { "POST", "offers/suggested" },
        { "GET", "intake/VP-ID-0428" },
        { "POST", "intake" },
        { "POST", "check-ins" },
    };

    private static HttpRequestMessage Request(string method, string path) => new(new HttpMethod(method), path)
    {
        Content = method == "POST"
            ? JsonContent.Create(new
            {
                taskId = UnknownId,
                volunteerId = UnknownId,
                passportCode = MayasPassport,
                taskIds = new[] { UnknownId },
                slotIds = new[] { UnknownId },
                passCode = "VP-00000000",
            })
            : null,
    };

    [Theory]
    [MemberData(nameof(Endpoints))]
    public async Task Selection_is_for_organisers_only(string method, string endpoint)
    {
        var volunteer = await factory.SignInAsync(Maya);
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);

        using var request = Request(method, $"{posting.Path}/{endpoint}");
        await JsonAssert.ProblemAsync(await volunteer.SendAsync(request), HttpStatusCode.Forbidden);
    }

    [Theory]
    [MemberData(nameof(Endpoints))]
    public async Task Selection_at_an_unknown_posting_is_not_found(string method, string endpoint)
    {
        var organiser = await Organiser();

        using var request = Request(method, $"/api/postings/{UnknownId}/{endpoint}");
        await JsonAssert.ProblemAsync(await organiser.SendAsync(request), HttpStatusCode.NotFound);
    }
}
