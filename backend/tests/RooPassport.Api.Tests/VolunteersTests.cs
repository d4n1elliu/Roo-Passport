using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace RooPassport.Api.Tests;

/// <summary>
/// A volunteer's own record. The expected values for the demo's people are what the frontend's mock answers for the
/// same starting data.
/// </summary>
public sealed class VolunteersTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Passport = "/api/volunteers/me/passport";
    private const string Profile = "/api/volunteers/me/profile";
    private const string PracticeRuns = "/api/volunteers/me/practice-runs";
    private const int Decimals = 4;

    private async Task<JsonElement> GetAsync(string email, string path)
    {
        var client = await factory.SignInAsync(email);
        return await JsonAssert.ReadAsync(await client.GetAsync(path));
    }

    private static string[] Badges(JsonElement passport) =>
    [
        .. passport.GetProperty("badges").EnumerateArray().Select(badge =>
            $"{badge.Text("id")} {badge.GetProperty("earned").GetBoolean()} "
            + $"{badge.GetProperty("progress").GetProperty("count").GetInt32()}/{badge.GetProperty("progress").GetProperty("goal").GetInt32()}"),
    ];

    private static string[] Skills(JsonElement passport) =>
        [.. passport.GetProperty("skills").EnumerateArray().Select(skill => $"{skill.Text("name")} {skill.GetProperty("verified").GetBoolean()}")];

    [Fact]
    public async Task An_experienced_volunteers_passport_adds_up_their_record()
    {
        var passport = await GetAsync(DatabaseApiFactory.Alex, Passport);

        Assert.Equal("Alex Chen", passport.Text("name"));
        Assert.Equal("teal", passport.Text("avatar"));
        Assert.Equal("0107", passport.Text("memberNo"));
        Assert.Equal("VP-ID-0107", passport.Text("passportCode"));
        Assert.Equal(185, passport.GetProperty("points").GetInt32());
        Assert.Equal(16, passport.GetProperty("hours").GetDouble());
        Assert.Equal("Gold", passport.Text("tier"));
        Assert.Equal(JsonValueKind.Null, passport.GetProperty("nextTier").ValueKind);
        Assert.Equal(["Bronze", "Silver", "Gold"], passport.GetProperty("tiers").Strings("name"));
        Assert.Equal([20, 60, 110], passport.GetProperty("tiers").EnumerateArray().Select(tier => tier.GetProperty("at").GetInt32()));
        Assert.Equal("consistent", passport.Text("reliability"));
        Assert.Equal(0, passport.GetProperty("noShowEvents").GetArrayLength());
        Assert.Equal(0, passport.GetProperty("practice").GetProperty("runs").GetInt32());
        Assert.Equal(JsonValueKind.Null, passport.GetProperty("practice").GetProperty("latest").ValueKind);
        Assert.Equal(["Guest welcome True", "Event operations True", "Team coordination True"], Skills(passport));
        Assert.Equal(
            ["first-shift True 1/1", "reliable-volunteer True 3/3", "newcomer-mentor True 1/1", "event-hero True 2/2", "briefing-ace True 1/1"],
            Badges(passport));
        var badge = passport.GetProperty("badges")[0];
        Assert.Equal("First Shift", badge.Text("name"));
        Assert.Equal("Complete your first verified shift.", badge.Text("how"));

        var records = passport.GetProperty("records");
        Assert.Equal(5, records.GetArrayLength());
        var first = records[0];
        Assert.Equal("MLAI Winter Hack Night", first.Text("eventName"));
        Assert.Equal("2026-06-12", first.Text("date"));
        Assert.Equal("Check-in buddy", first.Text("taskTitle"));
        Assert.Equal(4, first.GetProperty("hours").GetDouble());
        Assert.Equal(35, first.GetProperty("points").GetInt32());
        Assert.True(first.GetProperty("onTime").GetBoolean());
        Assert.False(first.GetProperty("mentored").GetBoolean());
        Assert.True(first.GetProperty("feedback").GetBoolean());
        Assert.False(first.GetProperty("stamp").GetBoolean());

        var briefings = passport.GetProperty("briefings");
        Assert.Equal(2, briefings.GetArrayLength());
        Assert.Equal("Prompt Engineering Clinic", briefings[0].Text("eventName"));
        Assert.Equal("Check-in lead", briefings[0].Text("taskTitle"));
        Assert.Equal(3, briefings[0].GetProperty("score").GetInt32());
        Assert.Equal(3, briefings[0].GetProperty("outOf").GetInt32());

        var ledger = passport.GetProperty("ledger");
        Assert.Equal(15, ledger.GetArrayLength());
        Assert.Equal("MLAI Winter Hack Night", ledger[0].Text("eventName"));
        Assert.Equal("2026-06-12", ledger[0].Text("date"));
        Assert.Equal(20, ledger[0].GetProperty("points").GetInt32());
        Assert.Equal(20, ledger[0].GetProperty("balance").GetInt32());
        Assert.Equal("Completed a verified shift", ledger[0].Text("reason"));
        Assert.Equal("organiser", ledger[0].Text("source"));
        Assert.Equal("Arrived on time", ledger[1].Text("reason"));
        Assert.Equal(30, ledger[1].GetProperty("balance").GetInt32());
        Assert.Equal("Positive feedback from the organiser", ledger[14].Text("reason"));
        Assert.Equal(5, ledger[14].GetProperty("points").GetInt32());
        Assert.Equal(185, ledger[14].GetProperty("balance").GetInt32());
    }

    [Fact]
    public async Task A_newcomers_passport_is_empty_but_complete()
    {
        var passport = await GetAsync(DatabaseApiFactory.Sam, Passport);

        Assert.Equal("Sam Nguyen", passport.Text("name"));
        Assert.Equal("yellow", passport.Text("avatar"));
        Assert.Equal(0, passport.GetProperty("points").GetInt32());
        Assert.Equal(0, passport.GetProperty("hours").GetDouble());
        Assert.Equal(JsonValueKind.Null, passport.GetProperty("tier").ValueKind);
        Assert.Equal("Bronze", passport.GetProperty("nextTier").Text("name"));
        Assert.Equal(20, passport.GetProperty("nextTier").GetProperty("at").GetInt32());
        Assert.Equal("new", passport.Text("reliability"));
        Assert.Equal(["Guest welcome False"], Skills(passport));
        Assert.Equal(
            ["first-shift False 0/1", "reliable-volunteer False 0/3", "newcomer-mentor False 0/1", "event-hero False 0/2", "briefing-ace False 0/1"],
            Badges(passport));
        Assert.Equal(0, passport.GetProperty("records").GetArrayLength());
        Assert.Equal(0, passport.GetProperty("briefings").GetArrayLength());
        Assert.Equal(0, passport.GetProperty("ledger").GetArrayLength());
    }

    [Fact]
    public async Task No_shows_show_on_the_passport_and_never_take_the_balance_below_zero()
    {
        var passport = await GetAsync(DatabaseApiFactory.Jordan, Passport);

        Assert.Equal(30, passport.GetProperty("points").GetInt32());
        Assert.Equal("Bronze", passport.Text("tier"));
        Assert.Equal("Silver", passport.GetProperty("nextTier").Text("name"));
        Assert.Equal("building", passport.Text("reliability"));
        Assert.Equal(
            ["MLAI Winter Hack Night", "Prompt Engineering Clinic"],
            passport.GetProperty("noShowEvents").EnumerateArray().Select(name => name.GetString()));
        Assert.Equal(["Guest welcome True", "Event operations True"], Skills(passport));
        Assert.Equal(
            ["first-shift True 1/1", "reliable-volunteer False 1/3", "newcomer-mentor False 0/1", "event-hero False 0/2", "briefing-ace False 0/1"],
            Badges(passport));
        var ledger = passport.GetProperty("ledger");
        Assert.Equal([-20, 20, 10, -20, 20], ledger.EnumerateArray().Select(entry => entry.GetProperty("points").GetInt32()));
        Assert.Equal([0, 20, 30, 10, 30], ledger.EnumerateArray().Select(entry => entry.GetProperty("balance").GetInt32()));
        Assert.Equal("Did not turn up for a confirmed shift", ledger[0].Text("reason"));
    }

    [Fact]
    public async Task A_volunteer_sees_their_own_track_record()
    {
        var alex = await GetAsync(DatabaseApiFactory.Alex, "/api/volunteers/me/metrics");
        var sam = await GetAsync(DatabaseApiFactory.Sam, "/api/volunteers/me/metrics");
        var jordan = await GetAsync(DatabaseApiFactory.Jordan, "/api/volunteers/me/metrics");

        Assert.Equal(5, alex.GetProperty("events").GetInt32());
        Assert.Equal(1, alex.GetProperty("showUp").GetDouble());
        Assert.Equal(1, alex.GetProperty("punctuality").GetDouble());
        Assert.Equal(0, sam.GetProperty("events").GetInt32());
        Assert.Equal(JsonValueKind.Null, sam.GetProperty("showUp").ValueKind);
        Assert.Equal(JsonValueKind.Null, sam.GetProperty("punctuality").ValueKind);
        Assert.Equal(2, jordan.GetProperty("events").GetInt32());
        Assert.Equal(0.4, jordan.GetProperty("showUp").GetDouble(), Decimals);
        Assert.Equal(0.5, jordan.GetProperty("punctuality").GetDouble(), Decimals);
    }

    [Fact]
    public async Task Standings_list_every_volunteer_by_points_then_name()
    {
        var standings = await GetAsync(DatabaseApiFactory.Ellie, "/api/volunteers/standings");

        Assert.Equal(["Alex Chen", "Aria Wilson", "Ellie Martin", "Jordan Lee"], standings.Strings("name").Take(4));
        Assert.Equal([185, 130, 95, 30, 0, 0], standings.EnumerateArray().Select(row => row.GetProperty("points").GetInt32()));
        Assert.Equal(["Gold", "Gold", "Silver", "Bronze", null, null], standings.Strings("tier"));
        Assert.All(standings.Strings("volunteerId"), id => Assert.True(Guid.TryParse(id, out _)));
        Assert.DoesNotContain("Priya Nair", standings.Strings("name"));
    }

    [Fact]
    public async Task A_new_name_and_avatar_show_wherever_the_volunteer_appears()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);

        var profile = await JsonAssert.ReadAsync(await maya.PutAsJsonAsync(Profile, new { name = "  Maya P.  ", avatar = "pink" }));

        Assert.Equal("Maya P.", profile.Text("name"));
        Assert.Equal("pink", profile.Text("avatar"));
        var passport = await JsonAssert.ReadAsync(await maya.GetAsync(Passport));
        Assert.Equal("Maya P.", passport.Text("name"));
        Assert.Equal("pink", passport.Text("avatar"));
        Assert.Equal("Maya P.", (await JsonAssert.ReadAsync(await maya.GetAsync("/api/auth/session"))).Text("name"));
        Assert.Contains("Maya P.", (await JsonAssert.ReadAsync(await maya.GetAsync("/api/volunteers/standings"))).Strings("name"));
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var posting = await TestPosting.SeededAsync(factory, "Community AI Night", "Check-in buddy");
        var roster = await JsonAssert.ReadAsync(await organiser.GetAsync($"{posting.Path}/roster"));
        Assert.Equal(["Maya P."], roster.GetProperty("tasks")[1].GetProperty("invitable").Strings("name"));
    }

    public static TheoryData<object> InvalidProfiles => new()
    {
        new { name = "   ", avatar = "teal" },
        new { name = new string('a', 51), avatar = "teal" },
        new { avatar = "teal" },
        new { name = "Ellie" },
        new { name = "Ellie", avatar = "green" },
        new { name = "Ellie", avatar = 1 },
    };

    [Theory]
    [MemberData(nameof(InvalidProfiles))]
    public async Task A_profile_that_is_incomplete_or_not_valid_is_refused(object profile)
    {
        var ellie = await factory.SignInAsync(DatabaseApiFactory.Ellie);

        await JsonAssert.ProblemAsync(await ellie.PutAsJsonAsync(Profile, profile), HttpStatusCode.BadRequest);
        var passport = await JsonAssert.ReadAsync(await ellie.GetAsync(Passport));
        Assert.Equal("Ellie Martin", passport.Text("name"));
        Assert.Equal("blue", passport.Text("avatar"));
    }

    [Fact]
    public async Task Practice_runs_are_counted_and_the_latest_is_kept()
    {
        var aria = await factory.SignInAsync(DatabaseApiFactory.Aria);

        await JsonAssert.ReadAsync(await aria.PostAsJsonAsync(PracticeRuns, new { seconds = 95, retries = 3 }), HttpStatusCode.Created);
        var summary = await JsonAssert.ReadAsync(
            await aria.PostAsJsonAsync(PracticeRuns, new { seconds = 61, retries = 0 }),
            HttpStatusCode.Created);

        Assert.Equal(2, summary.GetProperty("runs").GetInt32());
        Assert.Equal(61, summary.GetProperty("latest").GetProperty("seconds").GetInt32());
        Assert.Equal(0, summary.GetProperty("latest").GetProperty("retries").GetInt32());
        var passport = await JsonAssert.ReadAsync(await aria.GetAsync(Passport));
        Assert.Equal(summary.GetRawText(), passport.GetProperty("practice").GetRawText());
        var other = await GetAsync(DatabaseApiFactory.Jordan, Passport);
        Assert.Equal(0, other.GetProperty("practice").GetProperty("runs").GetInt32());
    }

    public static TheoryData<object> InvalidRuns => new()
    {
        new { seconds = 0, retries = 0 },
        new { seconds = 30, retries = -1 },
        new { seconds = 30.5, retries = 0 },
        new { seconds = 30 },
        new { retries = 2 },
    };

    [Theory]
    [MemberData(nameof(InvalidRuns))]
    public async Task A_practice_run_that_is_not_valid_is_refused(object run)
    {
        var jordan = await factory.SignInAsync(DatabaseApiFactory.Jordan);

        await JsonAssert.ProblemAsync(await jordan.PostAsJsonAsync(PracticeRuns, run), HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task These_are_for_volunteers_only()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);

        await JsonAssert.ProblemAsync(await organiser.GetAsync("/api/volunteers/me/metrics"), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.GetAsync(Passport), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(Profile, new { name = "Priya", avatar = "teal" }), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.PostAsJsonAsync(PracticeRuns, new { seconds = 30, retries = 0 }), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await organiser.GetAsync("/api/volunteers/standings"), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await factory.CreateClient().GetAsync(Passport), HttpStatusCode.Unauthorized);
    }
}
