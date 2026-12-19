using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure.Seed;

namespace RooPassport.Infrastructure.Tests;

public sealed class DemoDataTests(DatabaseFixture fixture) : IClassFixture<DatabaseFixture>
{
    [Fact]
    public async Task The_demo_starts_with_its_people_events_and_postings()
    {
        await using var scope = fixture.CreateScope();
        var database = scope.Database();

        Assert.Equal(7, await database.Users.CountAsync());
        Assert.Equal(6, await database.VolunteerProfiles.CountAsync());
        Assert.Equal(1, await database.Users.CountAsync(user => user.Role == UserRole.Organiser));
        Assert.Equal(4, await database.EventListings.CountAsync());
        Assert.Equal(6, await database.Postings.CountAsync());
        Assert.Equal(18, await database.PostingSlots.CountAsync());
        Assert.Equal(18, await database.PostingTasks.CountAsync());
        Assert.Equal(30, await database.Applications.CountAsync());
        Assert.Equal(2, await database.RoleTemplates.CountAsync());
        Assert.Equal(3, await database.RoleTemplateTasks.CountAsync());
        Assert.Equal(14, await database.ShiftRecords.CountAsync());
        Assert.Equal(6, await database.BriefingScores.CountAsync());
        Assert.Equal(0, await database.Shifts.CountAsync());
    }

    [Fact]
    public async Task Postings_list_in_the_order_they_were_created()
    {
        await using var scope = fixture.CreateScope();

        var names = await scope.Database().Postings
            .OrderBy(posting => posting.CreatedAt)
            .Select(posting => posting.EventName)
            .ToListAsync();

        Assert.Equal(
            ["Community AI Night", "AI Skills Workshop", "AI Engineer Sydney 2026", "Sydney Festival", "Vivid Sydney", "City2Surf"],
            names);
    }

    [Fact]
    public async Task A_posting_keeps_its_windows_tasks_and_quiz()
    {
        await using var scope = fixture.CreateScope();

        var posting = await scope.Database().Postings
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .SingleAsync(posting => posting.EventName == "Community AI Night");

        Assert.Equal(new TimeOnly(17, 15), posting.MeetTime);
        Assert.Equal(Weights.Default, posting.Weights);
        Assert.Null(posting.PublishedRelay);
        Assert.Equal(["Setup", "Main event", "Pack-down"], posting.Slots.Select(slot => slot.Label));
        Assert.Equal([false, true, false], posting.Slots.Select(slot => slot.IsMain));
        Assert.Equal(
            ["Check-in lead", "Check-in buddy", "Event floor support"],
            posting.Tasks.Select(task => task.Title));
        Assert.Equal(
            ["Front desk, Level 2 foyer", "Front desk, Level 2 foyer", "Main hall, by the stage door"],
            posting.Tasks.Select(task => task.MeetingPlace));

        var lead = posting.Tasks[0];
        Assert.Equal(Gate.LeadExperience, lead.Gate);
        Assert.Equal(3, lead.Duties.Count);
        Assert.Equal(3, lead.Scenarios.Count);
        Assert.Equal(1, lead.Scenarios[0].Answer);
        Assert.Equal("Switch to the printed backup list and tell the organiser.", lead.Scenarios[0].Options[1]);
    }

    [Fact]
    public async Task A_reset_dates_the_fictional_events_from_that_day_and_leaves_the_real_ones_alone()
    {
        await using var scope = fixture.CreateScope();
        var database = scope.Database();
        var aSaturday = new DateTimeOffset(2026, 12, 19, 3, 0, 0, TimeSpan.Zero);

        await DemoData.ResetAsync(database, aSaturday, CancellationToken.None);

        var dates = await database.Postings.ToDictionaryAsync(posting => posting.EventName, posting => posting.Date);
        Assert.Equal(new DateOnly(2027, 1, 7), dates["Community AI Night"]);
        Assert.Equal(DayOfWeek.Thursday, dates["Community AI Night"]?.DayOfWeek);
        Assert.Equal(new DateOnly(2027, 1, 30), dates["AI Skills Workshop"]);
        Assert.Equal(DayOfWeek.Saturday, dates["AI Skills Workshop"]?.DayOfWeek);
        Assert.Equal(new DateOnly(2026, 12, 7), dates["AI Engineer Sydney 2026"]);
        Assert.Null(dates["Sydney Festival"]);
    }

    [Fact]
    public async Task Every_task_at_every_posting_has_its_own_three_questions()
    {
        await using var scope = fixture.CreateScope();

        var tasks = await scope.Database().PostingTasks.ToListAsync();

        Assert.All(tasks, task => Assert.Equal(3, task.Scenarios.Count));
        Assert.All(tasks.SelectMany(task => task.Scenarios), scenario => Assert.Equal(3, scenario.Options.Count));
    }

    [Fact]
    public async Task The_conference_posting_carries_its_published_relay()
    {
        await using var scope = fixture.CreateScope();

        var posting = await scope.Database().Postings.SingleAsync(posting => posting.EventName == "AI Engineer Sydney 2026");

        var relay = Assert.IsType<PublishedRelay>(posting.PublishedRelay);
        Assert.Equal(["Official programme", "Pass types"], relay.Links.Select(link => link.Label));
        Assert.Equal(["timeline", "desk"], relay.Rounds.Select(round => round.Key));
        Assert.All(relay.Rounds, round =>
        {
            Assert.Equal(3, round.Destinations.Count);
            Assert.Equal(3, round.Cards.Count);
        });
    }

    [Fact]
    public async Task An_application_keeps_the_other_tasks_and_windows_the_volunteer_chose()
    {
        await using var scope = fixture.CreateScope();
        var database = scope.Database();
        var alex = await database.Users.SingleAsync(user => user.Email == "alex@example.org");

        var applications = await database.Applications
            .Include(application => application.AlsoTasks)
            .Include(application => application.Slots)
            .Where(application => application.UserId == alex.Id)
            .ToListAsync();

        Assert.Equal(6, applications.Count);
        Assert.All(applications, application =>
        {
            Assert.Equal("Event floor support", Assert.Single(application.AlsoTasks).Title);
            Assert.Equal(3, application.Slots.Count);
        });
        Assert.False(await database.Applications.AnyAsync(application =>
            database.Users.Any(user => user.Id == application.UserId && user.Email == "maya@example.org")));
    }

    [Theory]
    [InlineData("alex@example.org", 15, 185)]
    [InlineData("ellie@example.org", 7, 95)]
    [InlineData("jordan@example.org", 5, 30)]
    [InlineData("aria@example.org", 10, 130)]
    [InlineData("maya@example.org", 0, 0)]
    public async Task Each_volunteers_ledger_adds_up_to_the_points_the_demo_shows(string email, int entries, int points)
    {
        await using var scope = fixture.CreateScope();
        var database = scope.Database();
        var user = await database.Users.SingleAsync(user => user.Email == email);

        var kinds = await database.LedgerEntries
            .Where(entry => entry.UserId == user.Id)
            .OrderBy(entry => entry.Id)
            .Select(entry => entry.Kind)
            .ToListAsync();

        Assert.Equal(entries, kinds.Count);
        Assert.Equal(points, Ledger.BalanceOf(kinds));
    }

    [Fact]
    public async Task The_ledger_is_stored_in_date_order()
    {
        await using var scope = fixture.CreateScope();

        var dates = await scope.Database().LedgerEntries
            .OrderBy(entry => entry.Id)
            .Select(entry => entry.Date)
            .ToListAsync();

        Assert.Equal(37, dates.Count);
        Assert.Equal(dates.Order(), dates);
    }

    [Fact]
    public async Task A_profile_keeps_its_skills_and_track_record()
    {
        await using var scope = fixture.CreateScope();

        var jordan = await scope.Database().Users
            .Include(user => user.Profile)
            .SingleAsync(user => user.Email == "jordan@example.org");

        var profile = Assert.IsType<VolunteerProfile>(jordan.Profile);
        Assert.Equal(Avatar.Orange, profile.Avatar);
        Assert.Equal("0302", profile.MemberNo);
        Assert.Equal(["Event operations", "Guest welcome"], profile.Skills);
        Assert.Equal((5, 2, 1, 1), (profile.TrackCommitted, profile.TrackAttended, profile.TrackOnTime, profile.TrackReleased));
    }

    [Fact]
    public async Task Seeding_again_leaves_the_data_as_it_is()
    {
        await fixture.MigrateAndSeedAsync();

        await using var scope = fixture.CreateScope();
        Assert.Equal(7, await scope.Database().Users.CountAsync());
        Assert.Equal(6, await scope.Database().Postings.CountAsync());
    }
}
