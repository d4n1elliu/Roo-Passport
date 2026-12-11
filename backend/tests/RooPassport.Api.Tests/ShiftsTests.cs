using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Tests;

/// <summary>What a volunteer does with their own shift.</summary>
public sealed class ShiftsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Maya = DatabaseApiFactory.Maya;
    private const string Sam = DatabaseApiFactory.Sam;
    private const string Aria = DatabaseApiFactory.Aria;
    private const string Jordan = DatabaseApiFactory.Jordan;

    private static readonly DateOnly FarAhead = new(2099, 1, 1);
    private static readonly DateOnly LongAgo = new(2020, 1, 1);

    private async Task<JsonElement> ParticipationAsync(TestPosting posting, string email)
    {
        var client = await factory.SignInAsync(email);
        return await JsonAssert.ReadAsync(await client.GetAsync($"{posting.Path}/participation"));
    }

    [Fact]
    public async Task An_offer_shows_on_the_volunteers_participation()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var path = await posting.OfferAsync(factory, Maya);

        var shift = (await ParticipationAsync(posting, Maya)).GetProperty("shift");

        Assert.Equal(path, $"/api/shifts/{shift.Text("id")}");
        Assert.Equal(posting.TaskId.ToString(), shift.Text("taskId"));
        Assert.Equal("offered", shift.Text("status"));
        Assert.Equal("Chosen for the test · 80/100 match", shift.Text("offerReason"));
        Assert.False(shift.GetProperty("late").GetBoolean());
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("lateArrival").ValueKind);
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("passCode").ValueKind);
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("briefing").ValueKind);
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("pointsAwarded").ValueKind);
    }

    [Fact]
    public async Task The_briefing_has_the_quiz_and_a_relay_built_from_the_roster()
    {
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", "Check-in buddy");
        var sam = await factory.SignInAsync(Sam);
        var path = await posting.OfferAsync(factory, Sam);

        var briefing = await JsonAssert.ReadAsync(await sam.GetAsync($"{path}/briefing"));

        Assert.Equal("Check-in buddy", briefing.Text("taskTitle"));
        Assert.Equal(3, briefing.GetProperty("duties").GetArrayLength());
        var scenario = briefing.GetProperty("scenarios")[0];
        Assert.False(string.IsNullOrEmpty(scenario.Text("prompt")));
        Assert.False(string.IsNullOrEmpty(scenario.Text("coaching")));
        Assert.InRange(scenario.GetProperty("answer").GetInt32(), 0, scenario.GetProperty("options").GetArrayLength() - 1);
        Assert.Equal("Practise the tasks on your role card.", briefing.Text("relayIntro"));
        Assert.Equal(0, briefing.GetProperty("relayLinks").GetArrayLength());

        var relay = briefing.GetProperty("relay");
        Assert.Equal(["timeline", "station"], relay.Strings("id"));
        var timeline = relay[0];
        Assert.Equal(["arrive", "start", "end"], timeline.GetProperty("destinations").Strings("id"));
        Assert.Equal(["5:15 pm", "6:00 pm", "8:30 pm"], timeline.GetProperty("destinations").Strings("label"));
        Assert.Equal(
            ["Main event finishes", "Main event starts", "Meet your team"],
            timeline.GetProperty("cards").Strings("label"));
        Assert.Equal(["end", "start", "arrive"], timeline.GetProperty("cards").Strings("destination"));
        Assert.Equal("Volunteers meet at 5:15 pm, before the event starts.", timeline.GetProperty("cards")[2].Text("feedback"));
        var station = relay[1];
        Assert.Equal("Run your station: Check-in buddy", station.Text("title"));
        Assert.Equal(
            ["Front desk, Level 2 foyer", "Ask the lead", "End of shift"],
            station.GetProperty("destinations").Strings("label"));
        Assert.Equal(
            ["Start the shift", "Guest missing from the list", "Close the station"],
            station.GetProperty("cards").Strings("label"));
    }

    [Fact]
    public async Task An_event_with_a_published_programme_uses_its_own_relay_at_the_desk()
    {
        var desk = await TestPosting.SeededAsync(factory, "AI Engineer Sydney 2026", "Check-in buddy");
        var floor = await TestPosting.SeededAsync(factory, "AI Engineer Sydney 2026", "Event floor support");
        var sam = await factory.SignInAsync(Sam);
        var aria = await factory.SignInAsync(Aria);

        var atDesk = await JsonAssert.ReadAsync(await sam.GetAsync($"{await desk.OfferAsync(factory, Sam)}/briefing"));
        var onFloor = await JsonAssert.ReadAsync(await aria.GetAsync($"{await floor.OfferAsync(factory, Aria)}/briefing"));

        Assert.Equal(
            "Set up the opening timeline and route guests using the real conference programme.",
            atDesk.Text("relayIntro"));
        Assert.NotEqual(0, atDesk.GetProperty("relayLinks").GetArrayLength());
        Assert.StartsWith("https://", atDesk.GetProperty("relayLinks")[0].Text("url"), StringComparison.Ordinal);
        Assert.DoesNotContain("station", atDesk.GetProperty("relay").Strings("id"));
        Assert.Equal(["timeline", "station"], onFloor.GetProperty("relay").Strings("id"));
        Assert.Equal("Walkway blocked", onFloor.GetProperty("relay")[1].GetProperty("cards")[1].Text("label"));
        Assert.Equal(0, onFloor.GetProperty("relayLinks").GetArrayLength());
    }

    [Fact]
    public async Task Finishing_the_briefing_confirms_the_shift_and_issues_a_pass()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya);

        var shift = await JsonAssert.ReadAsync(await maya.PostAsJsonAsync($"{path}/briefing", new { score = 1 }));

        Assert.Equal("confirmed", shift.Text("status"));
        Assert.Matches("^VP-[0-9A-F]{8}$", shift.Text("passCode"));
        Assert.Equal(1, shift.GetProperty("briefing").GetProperty("score").GetInt32());
        Assert.Equal(TestPosting.QuizQuestions, shift.GetProperty("briefing").GetProperty("outOf").GetInt32());
        Assert.Equal(shift.GetRawText(), (await ParticipationAsync(posting, Maya)).GetProperty("shift").GetRawText());

        var again = await maya.PostAsJsonAsync($"{path}/briefing", new { score = 2 });
        await JsonAssert.ProblemAsync(again, HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task A_briefing_without_a_quiz_leaves_no_score()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya], quiz: false);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya);

        var briefing = await JsonAssert.ReadAsync(await maya.GetAsync($"{path}/briefing"));
        var shift = await JsonAssert.ReadAsync(await maya.PostAsJsonAsync($"{path}/briefing", new { score = 0 }));

        Assert.Equal(0, briefing.GetProperty("scenarios").GetArrayLength());
        Assert.Equal(["Keep walkways clear."], briefing.GetProperty("duties").EnumerateArray().Select(duty => duty.GetString()));
        Assert.Equal("confirmed", shift.Text("status"));
        Assert.Equal(JsonValueKind.Null, shift.GetProperty("briefing").ValueKind);
    }

    [Fact]
    public async Task A_score_that_is_not_possible_is_refused()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = $"{await posting.OfferAsync(factory, Maya)}/briefing";

        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, new { score = 3 }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, new { score = -1 }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, new { score = 1.5 }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(path, new { }), HttpStatusCode.BadRequest);
        Assert.Equal("offered", (await ParticipationAsync(posting, Maya)).GetProperty("shift").Text("status"));
    }

    [Fact]
    public async Task A_confirmed_volunteer_can_flag_and_unflag_running_late()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = $"{await posting.OfferAsync(factory, Maya, ShiftStatus.Confirmed)}/late";

        var flagged = await JsonAssert.ReadAsync(await maya.PutAsJsonAsync(path, new { late = true }));
        var cleared = await JsonAssert.ReadAsync(await maya.PutAsJsonAsync(path, new { late = false }));

        Assert.True(flagged.GetProperty("late").GetBoolean());
        Assert.False(cleared.GetProperty("late").GetBoolean());
        await JsonAssert.ProblemAsync(await maya.PutAsJsonAsync(path, new { }), HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Only_a_confirmed_shift_can_be_flagged_as_late()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya);

        var response = await maya.PutAsJsonAsync($"{path}/late", new { late = true });

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Asking_to_arrive_late_holds_the_briefing_until_the_organiser_decides()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya);

        var shift = await JsonAssert.ReadAsync(await maya.PostAsync($"{path}/late-arrival", null));

        Assert.Equal("asked", shift.Text("lateArrival"));
        Assert.True(shift.GetProperty("late").GetBoolean());
        Assert.Equal("offered", shift.Text("status"));
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync($"{path}/briefing", new { score = 2 }), HttpStatusCode.Conflict);
        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/late-arrival", null), HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Only_a_new_offer_can_be_answered_with_a_late_arrival()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya, ShiftStatus.Confirmed);

        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/late-arrival", null), HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task Declining_an_offer_passes_the_place_to_the_best_match_waiting()
    {
        var posting = await TestPosting.CreateAsync(factory, LongAgo, [Maya, Jordan, Aria]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya);

        var result = await JsonAssert.ReadAsync(await maya.PostAsync($"{path}/release", null));

        Assert.Equal("Aria Wilson", result.Text("replacedBy"));
        Assert.Equal(0, result.GetProperty("pointsDeducted").GetInt32());
        Assert.Empty(await posting.LedgerOfAsync(factory, Maya));

        var mine = await ParticipationAsync(posting, Maya);
        Assert.Equal(JsonValueKind.Null, mine.GetProperty("shift").ValueKind);
        Assert.Equal(JsonValueKind.Object, mine.GetProperty("application").ValueKind);
        Assert.True(mine.GetProperty("released").GetBoolean());
        Assert.False(mine.GetProperty("noShow").GetBoolean());

        var next = (await ParticipationAsync(posting, Aria)).GetProperty("shift");
        Assert.Equal("offered", next.Text("status"));
        Assert.Matches(@"^Next on the waitlist after a release · \d+/100 match$", next.Text("offerReason"));
        Assert.Equal(JsonValueKind.Null, (await ParticipationAsync(posting, Jordan)).GetProperty("shift").ValueKind);
        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/release", null), HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task A_volunteer_who_released_cannot_apply_again()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, []);
        var maya = await factory.SignInAsync(Maya);
        await maya.PostAsync($"{await posting.OfferAsync(factory, Maya)}/release", null);

        var response = await maya.PostAsJsonAsync($"{posting.Path}/applications", new
        {
            taskId = posting.TaskId,
            alsoTaskIds = Array.Empty<Guid>(),
            slotIds = new[] { posting.SlotId },
            briefingAcknowledged = true,
        });

        var problem = await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Equal("You released your spot at this event.", problem.Text("detail"));
    }

    [Fact]
    public async Task Releasing_a_confirmed_spot_at_short_notice_costs_points()
    {
        var posting = await TestPosting.CreateAsync(factory, LongAgo, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya, ShiftStatus.Confirmed);

        var result = await JsonAssert.ReadAsync(await maya.PostAsync($"{path}/release", null));

        Assert.Equal(JsonValueKind.Null, result.GetProperty("replacedBy").ValueKind);
        Assert.Equal(5, result.GetProperty("pointsDeducted").GetInt32());
        Assert.Equal([LedgerKind.LateRelease], await posting.LedgerOfAsync(factory, Maya));
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Releasing_a_confirmed_spot_with_notice_or_with_no_date_published_costs_nothing(bool dated)
    {
        var posting = await TestPosting.CreateAsync(factory, dated ? FarAhead : null, [Sam]);
        var sam = await factory.SignInAsync(Sam);
        var path = await posting.OfferAsync(factory, Sam, ShiftStatus.Confirmed);

        var result = await JsonAssert.ReadAsync(await sam.PostAsync($"{path}/release", null));

        Assert.Equal(0, result.GetProperty("pointsDeducted").GetInt32());
        Assert.Empty(await posting.LedgerOfAsync(factory, Sam));
    }

    [Theory]
    [InlineData(ShiftStatus.CheckedIn)]
    [InlineData(ShiftStatus.Verified)]
    public async Task A_shift_cannot_be_released_after_check_in(ShiftStatus status)
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya, status);

        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/release", null), HttpStatusCode.Conflict);
        Assert.Equal(JsonValueKind.Object, (await ParticipationAsync(posting, Maya)).GetProperty("shift").ValueKind);
    }

    [Fact]
    public async Task Another_volunteers_shift_answers_as_if_it_did_not_exist()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Sam]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Sam);

        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/release", null), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.PutAsJsonAsync($"{path}/late", new { late = true }), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.PostAsync($"{path}/late-arrival", null), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.GetAsync($"{path}/briefing"), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync($"{path}/briefing", new { score = 1 }), HttpStatusCode.NotFound);
        Assert.Equal("offered", (await ParticipationAsync(posting, Sam)).GetProperty("shift").Text("status"));
    }

    [Fact]
    public async Task These_shift_endpoints_are_for_volunteers_only()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Sam]);
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var path = await posting.OfferAsync(factory, Sam);

        await JsonAssert.ProblemAsync(await organiser.PostAsync($"{path}/release", null), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync($"{path}/late", new { late = true }), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.PostAsync($"{path}/late-arrival", null), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.GetAsync($"{path}/briefing"), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{path}/briefing", new { score = 1 }), HttpStatusCode.Forbidden);
    }
}
