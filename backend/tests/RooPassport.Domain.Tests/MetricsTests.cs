namespace RooPassport.Domain.Tests;

public sealed class MetricsTests
{
    [Fact]
    public void The_rates_are_empty_when_there_is_no_history_to_divide_by()
    {
        var metrics = Metrics.From(Histories.None);

        Assert.Null(metrics.ShowUp);
        Assert.Null(metrics.Punctuality);
        Assert.Null(metrics.BriefingAverage);
        Assert.Equal(0, metrics.NoShows);
    }

    [Fact]
    public void A_commitment_that_was_neither_attended_nor_released_is_a_no_show()
    {
        var metrics = Metrics.From(Histories.None with { Committed = 5, Attended = 2, OnTime = 1, Released = 1 });

        Assert.Equal(2, metrics.NoShows);
        Assert.Equal(0.4, metrics.ShowUp);
        Assert.Equal(0.5, metrics.Punctuality);
    }

    [Fact]
    public void No_shows_are_never_negative()
    {
        var metrics = Metrics.From(Histories.None with { Committed = 1, Attended = 1, Released = 1 });

        Assert.Equal(0, metrics.NoShows);
    }

    [Fact]
    public void Each_attended_shift_counts_as_an_event_done()
    {
        Assert.Equal(3, Metrics.From(Histories.None with { Committed = 4, Attended = 3 }).Events);
    }

    [Fact]
    public void The_briefing_average_is_the_share_right_first_try_whatever_the_length_of_each_quiz()
    {
        var history = Histories.None with { Briefings = [new BriefingResult(3, 3), new BriefingResult(2, 4)] };

        Assert.Equal(0.75, Metrics.From(history).BriefingAverage);
    }
}
