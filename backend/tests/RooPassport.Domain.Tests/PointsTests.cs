namespace RooPassport.Domain.Tests;

public sealed class PointsTests
{
    [Fact]
    public void A_completed_shift_with_nothing_extra_gives_20()
    {
        Assert.Equal(20, Points.For(new Recognition(OnTime: false, Mentored: false, Feedback: false)));
    }

    [Fact]
    public void On_time_adds_10_helping_a_newcomer_10_and_feedback_5()
    {
        Assert.Equal(30, Points.For(new Recognition(OnTime: true, Mentored: false, Feedback: false)));
        Assert.Equal(45, Points.For(new Recognition(OnTime: true, Mentored: true, Feedback: true)));
    }

    [Fact]
    public void There_is_no_tier_below_20_points_and_the_aim_is_Bronze()
    {
        Assert.Null(Points.TierFor(19));
        Assert.Equal("Bronze", Points.NextTierFor(19)?.Name);
    }

    [Fact]
    public void A_tier_is_reached_at_exactly_its_threshold()
    {
        Assert.Equal("Bronze", Points.TierFor(20)?.Name);
        Assert.Equal("Silver", Points.TierFor(60)?.Name);
        Assert.Equal("Gold", Points.NextTierFor(60)?.Name);
    }

    [Fact]
    public void There_is_nothing_further_to_aim_for_at_Gold()
    {
        Assert.Equal("Gold", Points.TierFor(110)?.Name);
        Assert.Null(Points.NextTierFor(110));
    }
}
