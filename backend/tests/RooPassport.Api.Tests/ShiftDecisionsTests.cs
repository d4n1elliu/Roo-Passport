using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Tests;

/// <summary>What an organiser decides about a volunteer's shift.</summary>
public sealed class ShiftDecisionsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Maya = DatabaseApiFactory.Maya;
    private const string Alex = DatabaseApiFactory.Alex;
    private const string Sam = DatabaseApiFactory.Sam;
    private const string Ellie = DatabaseApiFactory.Ellie;
    private const string Aria = DatabaseApiFactory.Aria;
    private const string Jordan = DatabaseApiFactory.Jordan;

    private static readonly DateOnly FarAhead = new(2099, 1, 1);

    private Task<HttpClient> Organiser() => factory.SignInAsync(DatabaseApiFactory.Priya);

    private async Task<JsonElement> ParticipationAsync(TestPosting posting, string email)
    {
        var client = await factory.SignInAsync(email);
        return await JsonAssert.ReadAsync(await client.GetAsync($"{posting.Path}/participation"));
    }

    [Fact]
    public async Task Waiting_for_a_late_arrival_keeps_their_place_and_lets_them_do_the_briefing()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya, Aria]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Maya, lateArrival: LateArrival.Asked);

        var result = await JsonAssert.ReadAsync(
            await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "wait" }));

        Assert.Equal("Maya Patel", result.Text("volunteerName"));
        Assert.Equal(JsonValueKind.Null, result.GetProperty("replacedBy").ValueKind);
        var shift = (await ParticipationAsync(posting, Maya)).GetProperty("shift");
        Assert.Equal("waiting", shift.Text("lateArrival"));
        Assert.True(shift.GetProperty("late").GetBoolean());
        var maya = await factory.SignInAsync(Maya);
        var confirmed = await JsonAssert.ReadAsync(await maya.PostAsJsonAsync($"{path}/briefing", new { score = 2 }));
        Assert.Equal("confirmed", confirmed.Text("status"));
    }

    [Fact]
    public async Task Replacing_a_late_arrival_offers_the_place_on_and_costs_them_points()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya, Jordan, Aria]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Maya, lateArrival: LateArrival.Asked);

        var result = await JsonAssert.ReadAsync(
            await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "replace" }));

        Assert.Equal("Maya Patel", result.Text("volunteerName"));
        Assert.Equal("Aria Wilson", result.Text("replacedBy"));
        Assert.Equal([LedgerKind.LateReplaced], await posting.LedgerOfAsync(factory, Maya));
        var mine = await ParticipationAsync(posting, Maya);
        Assert.True(mine.GetProperty("released").GetBoolean());
        Assert.False(mine.GetProperty("noShow").GetBoolean());
        Assert.Equal("offered", (await ParticipationAsync(posting, Aria)).GetProperty("shift").Text("status"));
    }

    [Fact]
    public async Task A_late_arrival_keeps_the_place_when_nobody_else_is_eligible()
    {
        // Sam has applied but has no lead experience, so there is nobody to pass the place to.
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Alex, Sam], Gate.LeadExperience);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Alex, lateArrival: LateArrival.Asked);

        var response = await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "replace" });

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        var mine = await ParticipationAsync(posting, Alex);
        Assert.Equal("asked", mine.GetProperty("shift").Text("lateArrival"));
        Assert.False(mine.GetProperty("released").GetBoolean());
        Assert.Empty(await posting.LedgerOfAsync(factory, Alex));
    }

    [Fact]
    public async Task There_must_be_a_late_arrival_to_decide()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var organiser = await Organiser();
        var asked = await posting.OfferAsync(factory, Maya, lateArrival: LateArrival.Waiting);
        var other = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var plain = await other.OfferAsync(factory, Maya);

        foreach (var path in new[] { asked, plain })
        {
            var response = await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "wait" });
            await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        }
    }

    [Fact]
    public async Task Removing_a_volunteer_who_never_did_the_briefing_counts_as_a_release()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Sam, Jordan]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Sam);

        var result = await JsonAssert.ReadAsync(
            await organiser.PostAsJsonAsync($"{path}/removal", new { reason = "incomplete-briefing" }));

        Assert.Equal("Sam Nguyen", result.Text("volunteerName"));
        Assert.Equal("Jordan Lee", result.Text("replacedBy"));
        var mine = await ParticipationAsync(posting, Sam);
        Assert.True(mine.GetProperty("released").GetBoolean());
        Assert.False(mine.GetProperty("noShow").GetBoolean());
        Assert.Empty(await posting.LedgerOfAsync(factory, Sam));
    }

    [Fact]
    public async Task Recording_a_no_show_costs_points_and_opens_the_place_when_nobody_is_waiting()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Sam]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Sam, ShiftStatus.Confirmed);

        var result = await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync($"{path}/removal", new { reason = "no-show" }));

        Assert.Equal("Sam Nguyen", result.Text("volunteerName"));
        Assert.Equal(JsonValueKind.Null, result.GetProperty("replacedBy").ValueKind);
        var mine = await ParticipationAsync(posting, Sam);
        Assert.Equal(JsonValueKind.Null, mine.GetProperty("shift").ValueKind);
        Assert.True(mine.GetProperty("released").GetBoolean());
        Assert.True(mine.GetProperty("noShow").GetBoolean());
        Assert.Equal([LedgerKind.NoShow], await posting.LedgerOfAsync(factory, Sam));
    }

    [Theory]
    [InlineData("incomplete-briefing", ShiftStatus.Confirmed)]
    [InlineData("incomplete-briefing", ShiftStatus.CheckedIn)]
    [InlineData("no-show", ShiftStatus.Offered)]
    [InlineData("no-show", ShiftStatus.CheckedIn)]
    public async Task A_removal_needs_the_shift_to_be_in_the_status_its_reason_is_for(string reason, ShiftStatus status)
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya, Aria]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Maya, status);

        var response = await organiser.PostAsJsonAsync($"{path}/removal", new { reason });

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Equal(JsonValueKind.Object, (await ParticipationAsync(posting, Maya)).GetProperty("shift").ValueKind);
        Assert.Empty(await posting.LedgerOfAsync(factory, Maya));
    }

    [Fact]
    public async Task Verifying_a_shift_awards_points_and_records_each_one()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Ellie]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Ellie, ShiftStatus.CheckedIn);

        var result = await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync(
            $"{path}/verification",
            new { onTime = true, mentored = false, feedback = true }));

        Assert.Equal(35, result.GetProperty("pointsAwarded").GetInt32());
        Assert.Equal(
            [LedgerKind.Completion, LedgerKind.OnTime, LedgerKind.Feedback],
            await posting.LedgerOfAsync(factory, Ellie));
        var shift = (await ParticipationAsync(posting, Ellie)).GetProperty("shift");
        Assert.Equal("verified", shift.Text("status"));
        Assert.Equal(35, shift.GetProperty("pointsAwarded").GetInt32());

        var record = Assert.Single(await factory.DatabaseAsync(database =>
            database.ShiftRecords.Where(record => record.PostingId == posting.Id).ToListAsync()));
        Assert.Equal(posting.EventName, record.EventName);
        Assert.Equal(FarAhead, record.Date);
        Assert.Equal(TestPosting.TaskTitle, record.TaskTitle);
        Assert.Equal("Event operations", record.Skill);
        Assert.Equal(3.5, record.Hours);
        Assert.True(record is { OnTime: true, Mentored: false, Feedback: true, Stamp: false });

        var again = await organiser.PostAsJsonAsync($"{path}/verification", new { onTime = true, mentored = true, feedback = true });
        await JsonAssert.ProblemAsync(again, HttpStatusCode.Conflict);
    }

    [Theory]
    [InlineData(false, new[] { LedgerKind.Completion, LedgerKind.LateUnflagged })]
    [InlineData(true, new[] { LedgerKind.Completion })]
    public async Task Arriving_late_costs_points_only_when_it_was_not_flagged(bool flagged, LedgerKind[] expected)
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Ellie]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Ellie, ShiftStatus.Confirmed);
        var ellie = await factory.SignInAsync(Ellie);
        await ellie.PutAsJsonAsync($"{path}/late", new { late = flagged });
        await factory.DatabaseAsync(database => database.Shifts
            .Where(shift => shift.PostingId == posting.Id)
            .ExecuteUpdateAsync(shift => shift.SetProperty(checkedIn => checkedIn.Status, ShiftStatus.CheckedIn)));

        var result = await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync(
            $"{path}/verification",
            new { onTime = false, mentored = false, feedback = false }));

        Assert.Equal(20, result.GetProperty("pointsAwarded").GetInt32());
        Assert.Equal(expected, await posting.LedgerOfAsync(factory, Ellie));
    }

    [Theory]
    [InlineData(ShiftStatus.Offered)]
    [InlineData(ShiftStatus.Confirmed)]
    public async Task Only_a_checked_in_shift_can_be_verified(ShiftStatus status)
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Maya, status);

        var response = await organiser.PostAsJsonAsync($"{path}/verification", new { onTime = true, mentored = false, feedback = false });

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Conflict);
        Assert.Empty(await posting.LedgerOfAsync(factory, Maya));
    }

    [Fact]
    public async Task A_decision_that_is_incomplete_is_refused()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var organiser = await Organiser();
        var path = await posting.OfferAsync(factory, Maya, ShiftStatus.CheckedIn);

        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "maybe" }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{path}/removal", new { }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{path}/removal", new { reason = "left-early" }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{path}/verification", new { onTime = true }), HttpStatusCode.BadRequest);
        Assert.Equal("checked-in", (await ParticipationAsync(posting, Maya)).GetProperty("shift").Text("status"));
    }

    [Fact]
    public async Task These_decisions_are_for_organisers_only()
    {
        var posting = await TestPosting.CreateAsync(factory, FarAhead, [Maya]);
        var maya = await factory.SignInAsync(Maya);
        var path = await posting.OfferAsync(factory, Maya, ShiftStatus.CheckedIn);

        await JsonAssert.ProblemAsync(await maya.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "wait" }), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync($"{path}/removal", new { reason = "no-show" }), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(
            await maya.PostAsJsonAsync($"{path}/verification", new { onTime = true, mentored = true, feedback = true }),
            HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task A_decision_about_an_unknown_shift_is_not_found()
    {
        var organiser = await Organiser();
        const string path = "/api/shifts/0197a5d2-0000-7000-8000-000000000000";

        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync($"{path}/late-arrival/decision", new { decision = "wait" }), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync($"{path}/removal", new { reason = "no-show" }), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await organiser.PostAsJsonAsync($"{path}/verification", new { onTime = true, mentored = true, feedback = true }),
            HttpStatusCode.NotFound);
    }
}
