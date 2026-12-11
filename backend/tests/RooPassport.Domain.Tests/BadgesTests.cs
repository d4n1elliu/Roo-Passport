namespace RooPassport.Domain.Tests;

public sealed class BadgesTests
{
    private static IReadOnlyList<LedgerKind> Shift(bool onTime, bool mentored = false, bool feedback = false) =>
        Ledger.MeritsFor(new Recognition(onTime, mentored, feedback));

    [Fact]
    public void A_volunteer_with_no_history_starts_at_nothing()
    {
        var progress = Badges.Progress([], []);

        Assert.Equal(Enum.GetValues<BadgeId>().Length, progress.Count);
        Assert.All(progress.Values, count => Assert.Equal(0, count));
    }

    [Fact]
    public void On_time_shifts_count_towards_Reliable_Volunteer_and_stop_at_its_goal_of_three()
    {
        var two = Badges.Progress([.. Shift(true), .. Shift(false), .. Shift(true)], []);
        Assert.Equal(1, two[BadgeId.FirstShift]);
        Assert.Equal(2, two[BadgeId.ReliableVolunteer]);

        var four = Badges.Progress([.. Shift(true), .. Shift(true), .. Shift(true), .. Shift(true)], []);
        Assert.Equal(3, four[BadgeId.ReliableVolunteer]);
    }

    [Fact]
    public void Helping_a_newcomer_positive_feedback_and_a_perfect_first_try_at_a_briefing_count()
    {
        var progress = Badges.Progress(
            [.. Shift(false, true, true), .. Shift(false, false, true)],
            [new BriefingResult(2, 3), new BriefingResult(3, 3)]);

        Assert.Equal(1, progress[BadgeId.NewcomerMentor]);
        Assert.Equal(2, progress[BadgeId.EventHero]);
        Assert.Equal(1, progress[BadgeId.BriefingAce]);
        Assert.Equal(0, Badges.Progress([LedgerKind.NoShow, LedgerKind.LateRelease], [])[BadgeId.FirstShift]);
        Assert.Equal(0, Badges.Progress([], [new BriefingResult(2, 3)])[BadgeId.BriefingAce]);
    }
}
