namespace RooPassport.Domain.Tests;

public sealed class LedgerTests
{
    [Fact]
    public void A_shift_gives_one_entry_and_one_more_for_each_thing_the_organiser_ticked()
    {
        Assert.Equal(
            [LedgerKind.Completion],
            Ledger.MeritsFor(new Recognition(OnTime: false, Mentored: false, Feedback: false)));
        Assert.Equal(
            [LedgerKind.Completion, LedgerKind.OnTime, LedgerKind.Mentored, LedgerKind.Feedback],
            Ledger.MeritsFor(new Recognition(OnTime: true, Mentored: true, Feedback: true)));
    }

    [Fact]
    public void The_merits_add_up_to_the_points_for_the_same_shift()
    {
        var shift = new Recognition(OnTime: true, Mentored: false, Feedback: true);

        Assert.Equal(Points.For(shift), Ledger.BalanceOf(Ledger.MeritsFor(shift)));
    }

    [Fact]
    public void A_release_is_late_only_with_less_than_48_hours_of_notice()
    {
        Assert.False(Ledger.IsLateRelease(Ledger.LateReleaseHours));
        Assert.True(Ledger.IsLateRelease(Ledger.LateReleaseHours - 1));
        Assert.True(Ledger.IsLateRelease(-3));
    }

    [Fact]
    public void A_release_is_never_late_for_an_event_with_no_published_date()
    {
        Assert.False(Ledger.IsLateRelease(null));
    }

    [Fact]
    public void An_empty_ledger_starts_at_nothing()
    {
        Assert.Empty(Ledger.RunningBalances([]));
        Assert.Equal(0, Ledger.BalanceOf([]));
    }

    [Fact]
    public void Demerits_come_off_what_has_been_earned()
    {
        Assert.Equal(
            [20, 30, 25, 5],
            Ledger.RunningBalances(
                [LedgerKind.Completion, LedgerKind.OnTime, LedgerKind.LateRelease, LedgerKind.NoShow]));
    }

    [Fact]
    public void A_balance_never_goes_below_zero_and_points_earned_afterwards_count_in_full()
    {
        Assert.Equal(
            [0, 20, 0, 0, 20],
            Ledger.RunningBalances(
                [LedgerKind.NoShow, LedgerKind.Completion, LedgerKind.NoShow, LedgerKind.NoShow, LedgerKind.Completion]));
    }

    [Fact]
    public void Every_ledger_kind_has_points()
    {
        Assert.All(Enum.GetValues<LedgerKind>(), kind => Assert.NotEqual(0, Ledger.PointsFor(kind)));
    }
}
