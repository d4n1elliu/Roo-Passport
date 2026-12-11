namespace RooPassport.Domain.Tests;

public sealed class RankingTests
{
    private static string[] Names(params Ranked[] rows) => [.. rows.Order(Ranking.Order).Select(row => row.Name)];

    [Fact]
    public void The_higher_score_comes_first()
    {
        Assert.Equal(
            ["High", "Low"],
            Names(new Ranked("Low", 40, 30, false), new Ranked("High", 90, 0, false)));
    }

    [Fact]
    public void A_tie_goes_to_whoever_has_waited_longer()
    {
        Assert.Equal(
            ["Patient", "Recent"],
            Names(new Ranked("Recent", 70, 3, false), new Ranked("Patient", 70, 21, false)));
    }

    [Fact]
    public void Equal_applicants_fall_back_to_the_name_so_the_order_is_stable()
    {
        Assert.Equal(
            ["Aria", "Sam"],
            Names(new Ranked("Sam", 70, 10, false), new Ranked("Aria", 70, 10, false)));
    }

    [Fact]
    public void A_prioritised_applicant_comes_ahead_of_a_higher_score()
    {
        Assert.Equal(
            ["Newcomer", "Veteran"],
            Names(new Ranked("Veteran", 90, 30, false), new Ranked("Newcomer", 40, 0, true)));
    }

    [Fact]
    public void Prioritised_applicants_are_ranked_among_themselves_by_score()
    {
        Assert.Equal(
            ["High", "Low"],
            Names(new Ranked("Low", 40, 0, true), new Ranked("High", 60, 0, true)));
    }
}
