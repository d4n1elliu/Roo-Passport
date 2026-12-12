using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

using Microsoft.EntityFrameworkCore;

namespace RooPassport.Api.Tests;

/// <summary>What only a demo server offers: the Shift Missions scenario and putting the data back.</summary>
public sealed class DemoTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Mission = "/api/demo/mission";
    private const string Stamps = "/api/demo/mission/stamps";
    private const string Passport = "/api/volunteers/me/passport";

    private static readonly string[] SeededPostings =
    [
        "Community AI Night",
        "AI Skills Workshop",
        "AI Engineer Sydney 2026",
        "Sydney Festival",
        "Vivid Sydney",
        "City2Surf",
    ];

    [Theory]
    [InlineData(DatabaseApiFactory.Maya)]
    [InlineData(DatabaseApiFactory.Priya)]
    public async Task Any_signed_in_user_gets_the_missions_cast_and_details(string email)
    {
        var client = await factory.SignInAsync(email);

        var mission = await JsonAssert.ReadAsync(await client.GetAsync(Mission));

        Assert.Equal("Hacks of Kindness", mission.Text("eventName"));
        Assert.Equal("https://mlai.au/kindness", mission.Text("listingUrl"));
        Assert.Equal("Check-in buddy", mission.Text("taskTitle"));
        Assert.Equal(
            [
                "Greet every guest and find their name on the list.",
                "Hand out name tags and point people to the main room.",
                "Ask the check-in lead whenever you are unsure.",
            ],
            mission.GetProperty("duties").EnumerateArray().Select(duty => duty.GetString()));
        Assert.Equal("Demo welcome desk", mission.Text("meetingPlace"));
        Assert.Equal("08:45", mission.Text("meetTime"));
        Assert.Equal("09:10", mission.Text("lateTime"));
        Assert.Equal(2, mission.GetProperty("hours").GetDouble());
        Assert.Equal("Alex Chen", mission.Text("leadName"));
        Assert.Equal("Sam Nguyen", mission.GetProperty("buddy").Text("name"));
        Assert.True(Guid.TryParse(mission.GetProperty("buddy").Text("volunteerId"), out _));
        Assert.Equal(["Maya Patel", "Ellie Martin"], mission.GetProperty("waitlist").Strings("name"));
    }

    [Fact]
    public async Task A_mission_stamp_is_added_to_the_passport_once()
    {
        // Each test here starts from the demo's own data, whatever ran before it.
        var sam = await factory.SignInAsync(DatabaseApiFactory.Sam);
        await sam.DeleteAsync("/api/demo/data");
        var mission = await JsonAssert.ReadAsync(await sam.GetAsync(Mission));
        var volunteerId = mission.GetProperty("buddy").Text("volunteerId");

        var first = await JsonAssert.ReadAsync(await sam.PostAsJsonAsync(Stamps, new { volunteerId, onTime = true }));
        var repeat = await JsonAssert.ReadAsync(await sam.PostAsJsonAsync(Stamps, new { volunteerId, onTime = false }));

        Assert.Equal(30, first.GetProperty("points").GetInt32());
        Assert.Equal("Bronze", first.Text("tier"));
        Assert.Equal(first.GetRawText(), repeat.GetRawText());

        var passport = await JsonAssert.ReadAsync(await sam.GetAsync(Passport));
        Assert.Equal(30, passport.GetProperty("points").GetInt32());
        Assert.Equal(2, passport.GetProperty("hours").GetDouble());
        var record = Assert.Single(passport.GetProperty("records").EnumerateArray());
        Assert.Equal("Hacks of Kindness", record.Text("eventName"));
        Assert.Equal("2026-12-05", record.Text("date"));
        Assert.Equal("Check-in buddy", record.Text("taskTitle"));
        Assert.Equal(30, record.GetProperty("points").GetInt32());
        Assert.True(record.GetProperty("stamp").GetBoolean());
        Assert.True(record.GetProperty("onTime").GetBoolean());
        Assert.Equal(["scenario", "scenario"], passport.GetProperty("ledger").Strings("source"));
        Assert.Equal(["Completed a verified shift", "Arrived on time"], passport.GetProperty("ledger").Strings("reason"));
        // A stamp is not a shift at a posting, so Sam is still a first-timer where places are kept for them.
        var metrics = await JsonAssert.ReadAsync(await sam.GetAsync("/api/volunteers/me/metrics"));
        Assert.Equal(0, metrics.GetProperty("events").GetInt32());
    }

    [Fact]
    public async Task A_stamp_can_be_recorded_by_the_organiser_and_without_the_on_time_points()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        await organiser.DeleteAsync("/api/demo/data");
        var mission = await JsonAssert.ReadAsync(await organiser.GetAsync(Mission));
        var volunteerId = mission.GetProperty("waitlist")[1].Text("volunteerId");

        var stamped = await JsonAssert.ReadAsync(await organiser.PostAsJsonAsync(Stamps, new { volunteerId, onTime = false }));

        // Ellie starts on 95 points, and a stamp without the on-time points adds 20.
        Assert.Equal(115, stamped.GetProperty("points").GetInt32());
        Assert.Equal("Gold", stamped.Text("tier"));
    }

    [Fact]
    public async Task Only_the_missions_buddy_and_waitlist_can_be_stamped()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var alex = await factory.SignInAsync(DatabaseApiFactory.Alex);
        var lead = (await JsonAssert.ReadAsync(await alex.GetAsync("/api/auth/session"))).Text("id");
        var mine = (await JsonAssert.ReadAsync(await maya.GetAsync("/api/auth/session"))).Text("id");

        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(Stamps, new { volunteerId = lead, onTime = true }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(
            await maya.PostAsJsonAsync(Stamps, new { volunteerId = "0197a5d2-0000-7000-8000-000000000000", onTime = true }),
            HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(Stamps, new { onTime = true }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await maya.PostAsJsonAsync(Stamps, new { volunteerId = mine }), HttpStatusCode.BadRequest);
        Assert.Equal(0, (await JsonAssert.ReadAsync(await alex.GetAsync(Passport))).GetProperty("records").EnumerateArray().Count(record => record.GetProperty("stamp").GetBoolean()));
    }

    [Fact]
    public async Task Resetting_puts_everything_back_and_keeps_people_signed_in()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var night = await TestPosting.SeededAsync(factory, "Community AI Night", "Check-in buddy");
        var extra = await TestPosting.CreateAsync(factory, new DateOnly(2099, 1, 1), [DatabaseApiFactory.Aria]);
        await maya.PutAsJsonAsync("/api/volunteers/me/profile", new { name = "Someone Else", avatar = "pink" });
        await maya.PostAsJsonAsync("/api/volunteers/me/practice-runs", new { seconds = 40, retries = 1 });
        await maya.PostAsJsonAsync($"{night.Path}/applications", new
        {
            taskId = night.TaskId,
            alsoTaskIds = Array.Empty<Guid>(),
            slotIds = new[] { night.SlotId },
            briefingAcknowledged = true,
        });
        await organiser.PostAsync($"{night.Path}/offers/suggested", null);
        await organiser.PutAsJsonAsync(
            $"{night.Path}/weights",
            new { reliability = 0, experience = 0, fit = 0, availability = 0, briefing = 0, fairness = 50 });
        var mission = await JsonAssert.ReadAsync(await maya.GetAsync(Mission));
        await maya.PostAsJsonAsync(Stamps, new { volunteerId = mission.GetProperty("waitlist")[0].Text("volunteerId"), onTime = true });

        var response = await organiser.DeleteAsync("/api/demo/data");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var passport = await JsonAssert.ReadAsync(await maya.GetAsync(Passport));
        Assert.Equal("Maya Patel", passport.Text("name"));
        Assert.Equal("coral", passport.Text("avatar"));
        Assert.Equal(0, passport.GetProperty("points").GetInt32());
        Assert.Equal(0, passport.GetProperty("records").GetArrayLength());
        Assert.Equal(0, passport.GetProperty("ledger").GetArrayLength());
        Assert.Equal(0, passport.GetProperty("practice").GetProperty("runs").GetInt32());

        var postings = await JsonAssert.ReadAsync(await maya.GetAsync("/api/postings"));
        Assert.Equal(SeededPostings, postings.Strings("eventName"));
        Assert.DoesNotContain(extra.Id.ToString(), postings.Strings("id"));
        var again = await TestPosting.SeededAsync(factory, "Community AI Night", "Check-in buddy");
        var participation = await JsonAssert.ReadAsync(await maya.GetAsync($"{again.Path}/participation"));
        Assert.Equal(JsonValueKind.Null, participation.GetProperty("application").ValueKind);
        var rows = await JsonAssert.ReadAsync(await organiser.GetAsync($"{again.Path}/leaderboard"));
        Assert.Equal([92, 88, 77, 62, 50], rows.EnumerateArray().Select(row => row.GetProperty("total").GetInt32()));
        Assert.All(rows.EnumerateArray(), row => Assert.Equal("can-offer", row.GetProperty("standing").Text("kind")));
        Assert.Equal(4, (await JsonAssert.ReadAsync(await maya.GetAsync("/api/events"))).GetArrayLength());
        Assert.Equal(["Check-in", "Floor"], (await JsonAssert.ReadAsync(await organiser.GetAsync("/api/role-templates"))).Strings("name"));
        var standings = await JsonAssert.ReadAsync(await maya.GetAsync("/api/volunteers/standings"));
        Assert.Equal([185, 130, 95, 30, 0, 0], standings.EnumerateArray().Select(row => row.GetProperty("points").GetInt32()));

        var counts = await factory.DatabaseAsync(async database => new[]
        {
            await database.Users.CountAsync(),
            await database.Shifts.CountAsync(),
            await database.Departures.CountAsync(),
            await database.Applications.CountAsync(),
            await database.ShiftRecords.CountAsync(),
            await database.LedgerEntries.CountAsync(),
        });
        Assert.Equal([7, 0, 0, 30, 14, 37], counts);
    }

    [Fact]
    public async Task The_demo_endpoints_need_a_signed_in_user()
    {
        var client = factory.CreateClient();

        await JsonAssert.ProblemAsync(await client.DeleteAsync("/api/demo/data"), HttpStatusCode.Unauthorized);
        await JsonAssert.ProblemAsync(await client.GetAsync(Mission), HttpStatusCode.Unauthorized);
        await JsonAssert.ProblemAsync(await client.PostAsJsonAsync(Stamps, new { onTime = true }), HttpStatusCode.Unauthorized);
    }
}
