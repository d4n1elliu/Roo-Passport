namespace RooPassport.Domain;

public static class Scoring
{
    // Showing up matters most, then punctuality, then how rarely a spot is handed back. The three sum to 1.
    private const double ShowUpShare = 0.65;
    private const double PunctualityShare = 0.25;
    private const double KeptSpotShare = 0.1;

    // A newcomer is scored just above the midpoint, so no history is neither a penalty nor a free pass.
    private const double ReliabilityWithoutHistory = 0.6;

    private const double EventsForFullExperience = 5;

    // Asking for the task counts for more than already having its skill, so newcomers can still fit well.
    private const double ChoseTaskShare = 0.6;
    private const double ChoseSameGroupShare = 0.3;
    private const double HasSkillShare = 0.4;

    // Someone who cannot cover the main event is half as useful, however many other windows they offer.
    private const double WithoutMainWindowFactor = 0.5;

    private const double BriefingWithoutHistory = 0.5;

    private const double DaysWaitingForFullFairness = 30;

    public static CriterionScores CriterionScores(Applicant applicant)
    {
        ArgumentNullException.ThrowIfNull(applicant);
        var metrics = applicant.Metrics;
        var availability = (double)applicant.WindowsCovered / applicant.WindowsTotal
            * (applicant.CoversMainWindow ? 1 : WithoutMainWindowFactor);

        return new CriterionScores(
            Reliability: Math.Clamp(Reliability(metrics), 0, 1),
            Experience: Math.Clamp(metrics.Events / EventsForFullExperience, 0, 1),
            Fit: Math.Clamp(Fit(applicant.Preference, applicant.HasSkill), 0, 1),
            Availability: Math.Clamp(availability, 0, 1),
            Briefing: Math.Clamp(metrics.BriefingAverage ?? BriefingWithoutHistory, 0, 1),
            Fairness: Math.Clamp(applicant.DaysWaiting / DaysWaitingForFullFairness, 0, 1));
    }

    /// <summary>
    /// The weighted average of the criterion scores as a whole number out of 100. Dividing by the sum of the
    /// weights keeps the result out of 100 whatever the weights add up to.
    /// </summary>
    public static int MatchTotal(CriterionScores scores, Weights weights)
    {
        ArgumentNullException.ThrowIfNull(scores);
        ArgumentNullException.ThrowIfNull(weights);
        var weighted = scores.Reliability * weights.Reliability
            + scores.Experience * weights.Experience
            + scores.Fit * weights.Fit
            + scores.Availability * weights.Availability
            + scores.Briefing * weights.Briefing
            + scores.Fairness * weights.Fairness;
        var total = weights.Reliability + weights.Experience + weights.Fit
            + weights.Availability + weights.Briefing + weights.Fairness;

        // Halves round up, as the frontend's Math.round does, so both sides show the same score.
        return total > 0 ? (int)Math.Round(weighted / total * 100, MidpointRounding.AwayFromZero) : 0;
    }

    private static double Reliability(Metrics metrics)
    {
        if (metrics.Committed == 0)
        {
            return ReliabilityWithoutHistory;
        }

        return ShowUpShare * (metrics.ShowUp ?? 0)
            + PunctualityShare * (metrics.Punctuality ?? 0)
            + KeptSpotShare * (1 - (double)metrics.Released / metrics.Committed);
    }

    private static double Fit(Preference preference, bool hasSkill)
    {
        var chose = preference switch
        {
            Preference.ThisTask => ChoseTaskShare,
            Preference.SameGroup => ChoseSameGroupShare,
            _ => 0,
        };
        return chose + (hasSkill ? HasSkillShare : 0);
    }
}
