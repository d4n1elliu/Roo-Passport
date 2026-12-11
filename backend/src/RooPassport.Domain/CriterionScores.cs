namespace RooPassport.Domain;

/// <summary>Each criterion scored 0 to 1 for one applicant and one task, before weighting.</summary>
public sealed record CriterionScores(
    double Reliability,
    double Experience,
    double Fit,
    double Availability,
    double Briefing,
    double Fairness);
