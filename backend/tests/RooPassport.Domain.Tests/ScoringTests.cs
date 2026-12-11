namespace RooPassport.Domain.Tests;

public sealed class ScoringTests
{
    private const int Precision = 10;

    private static Applicant ApplicantWith(History? history = null) => new(
        Metrics.From(history ?? Histories.None),
        Preference.ThisTask,
        HasSkill: true,
        WindowsCovered: 3,
        WindowsTotal: 3,
        CoversMainWindow: true,
        DaysWaiting: 30);

    private static CriterionScores Uniform(double value) => new(value, value, value, value, value, value);

    private static double[] All(CriterionScores scores) =>
        [scores.Reliability, scores.Experience, scores.Fit, scores.Availability, scores.Briefing, scores.Fairness];

    [Fact]
    public void A_newcomer_with_no_history_is_scored_at_the_neutral_defaults()
    {
        var scores = Scoring.CriterionScores(ApplicantWith());

        Assert.Equal(0.6, scores.Reliability);
        Assert.Equal(0, scores.Experience);
        Assert.Equal(0.5, scores.Briefing);
    }

    [Fact]
    public void A_perfect_record_gives_full_reliability()
    {
        var history = Histories.None with { Committed = 5, Attended = 5, OnTime = 5 };

        Assert.Equal(1, Scoring.CriterionScores(ApplicantWith(history)).Reliability);
    }

    [Fact]
    public void Reliability_blends_show_up_rate_punctuality_and_released_spots()
    {
        var history = Histories.None with { Committed = 4, Attended = 3, OnTime = 3, Released = 1 };

        Assert.Equal(
            0.65 * 0.75 + 0.25 * 1 + 0.1 * 0.75,
            Scoring.CriterionScores(ApplicantWith(history)).Reliability,
            Precision);
    }

    [Fact]
    public void Experience_is_capped_at_five_events()
    {
        var two = Histories.None with { Committed = 2, Attended = 2 };
        var eight = Histories.None with { Committed = 8, Attended = 8 };

        Assert.Equal(0.4, Scoring.CriterionScores(ApplicantWith(two)).Experience);
        Assert.Equal(1, Scoring.CriterionScores(ApplicantWith(eight)).Experience);
    }

    [Theory]
    [InlineData(Preference.ThisTask, true, 1)]
    [InlineData(Preference.ThisTask, false, 0.6)]
    [InlineData(Preference.SameGroup, false, 0.3)]
    [InlineData(Preference.Other, true, 0.4)]
    [InlineData(Preference.Other, false, 0)]
    public void Choosing_the_task_is_rewarded_more_than_already_having_its_skill(
        Preference preference,
        bool hasSkill,
        double expected)
    {
        var applicant = ApplicantWith() with { Preference = preference, HasSkill = hasSkill };

        Assert.Equal(expected, Scoring.CriterionScores(applicant).Fit);
    }

    [Fact]
    public void Availability_is_halved_when_the_main_window_is_not_covered()
    {
        var withMain = ApplicantWith() with { WindowsCovered = 2, CoversMainWindow = true };
        var withoutMain = ApplicantWith() with { WindowsCovered = 2, CoversMainWindow = false };

        Assert.Equal(2.0 / 3, Scoring.CriterionScores(withMain).Availability, Precision);
        Assert.Equal(1.0 / 3, Scoring.CriterionScores(withoutMain).Availability, Precision);
    }

    [Fact]
    public void No_availability_scores_zero()
    {
        var applicant = ApplicantWith() with { WindowsCovered = 0, CoversMainWindow = false };

        Assert.Equal(0, Scoring.CriterionScores(applicant).Availability);
    }

    [Fact]
    public void Briefing_uses_the_average_share_of_quiz_questions_right_first_try()
    {
        var perfect = new BriefingResult(3, 3);
        var twoPerfect = Histories.None with { Briefings = [perfect, perfect] };
        var oneMissed = Histories.None with { Briefings = [perfect, new BriefingResult(0, 5)] };

        Assert.Equal(1, Scoring.CriterionScores(ApplicantWith(twoPerfect)).Briefing);
        Assert.Equal(0.5, Scoring.CriterionScores(ApplicantWith(oneMissed)).Briefing);
    }

    [Fact]
    public void Fair_access_is_capped_at_thirty_days_of_waiting()
    {
        Assert.Equal(0.5, Scoring.CriterionScores(ApplicantWith() with { DaysWaiting = 15 }).Fairness);
        Assert.Equal(1, Scoring.CriterionScores(ApplicantWith() with { DaysWaiting = 45 }).Fairness);
    }

    [Fact]
    public void Every_score_stays_between_0_and_1()
    {
        var history = Histories.None with { Briefings = [new BriefingResult(9, 3)] };
        var applicant = ApplicantWith(history) with { WindowsCovered = 9, DaysWaiting = 400 };

        Assert.All(All(Scoring.CriterionScores(applicant)), score => Assert.InRange(score, 0, 1));
    }

    [Fact]
    public void The_default_weights_add_up_to_100()
    {
        var weights = Weights.Default;

        Assert.Equal(
            100,
            weights.Reliability + weights.Experience + weights.Fit + weights.Availability + weights.Briefing + weights.Fairness);
    }

    [Fact]
    public void A_perfect_applicant_gets_100_and_the_opposite_gets_0()
    {
        Assert.Equal(100, Scoring.MatchTotal(Uniform(1), Weights.Default));
        Assert.Equal(0, Scoring.MatchTotal(Uniform(0), Weights.Default));
    }

    [Fact]
    public void Each_criterion_is_weighted_by_its_share_of_the_total()
    {
        var scores = Uniform(1) with { Reliability = 0.6, Experience = 0 };

        Assert.Equal(68, Scoring.MatchTotal(scores, Weights.Default));
    }

    [Fact]
    public void The_total_stays_out_of_100_when_the_weights_do_not_add_up_to_100()
    {
        var doubled = Weights.Default with { Reliability = 50, Experience = 50 };

        Assert.Equal(100, Scoring.MatchTotal(Uniform(1), doubled));
        Assert.Equal(50, Scoring.MatchTotal(Uniform(0.5), doubled));
    }

    [Fact]
    public void The_total_is_0_when_every_weight_is_zero_with_nothing_to_divide_by()
    {
        Assert.Equal(0, Scoring.MatchTotal(Uniform(1), new Weights(0, 0, 0, 0, 0, 0)));
    }

    [Fact]
    public void A_total_ending_in_a_half_rounds_up()
    {
        var evenSplit = new Weights(Reliability: 1, Experience: 1, Fit: 0, Availability: 0, Briefing: 0, Fairness: 0);

        Assert.Equal(1, Scoring.MatchTotal(Uniform(0) with { Reliability = 0.01 }, evenSplit));
        Assert.Equal(63, Scoring.MatchTotal(Uniform(0) with { Reliability = 1, Experience = 0.25 }, evenSplit));
    }
}
