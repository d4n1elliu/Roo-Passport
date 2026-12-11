namespace RooPassport.Domain.Tests;

public sealed class ReliabilityTests
{
    [Fact]
    public void A_record_is_new_until_attendance_has_been_recorded_once()
    {
        Assert.Equal(ReliabilityTier.New, Reliability.TierFor(attended: 0, onTime: 0, noShows: 0));
    }

    [Fact]
    public void A_record_is_building_until_there_are_three_recorded_outcomes()
    {
        Assert.Equal(ReliabilityTier.Building, Reliability.TierFor(attended: 2, onTime: 2, noShows: 0));
    }

    [Fact]
    public void A_record_is_consistent_with_three_outcomes_and_two_in_three_on_time()
    {
        Assert.Equal(ReliabilityTier.Consistent, Reliability.TierFor(attended: 3, onTime: 2, noShows: 0));
        Assert.Equal(ReliabilityTier.Consistent, Reliability.TierFor(attended: 6, onTime: 4, noShows: 0));
    }

    [Fact]
    public void A_no_show_counts_as_an_outcome_that_was_not_on_time()
    {
        Assert.Equal(ReliabilityTier.Consistent, Reliability.TierFor(attended: 2, onTime: 2, noShows: 1));
        Assert.Equal(ReliabilityTier.Building, Reliability.TierFor(attended: 2, onTime: 2, noShows: 2));
        Assert.Equal(ReliabilityTier.Building, Reliability.TierFor(attended: 0, onTime: 0, noShows: 1));
    }
}
