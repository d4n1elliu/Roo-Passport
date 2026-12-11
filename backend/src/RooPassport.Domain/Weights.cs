namespace RooPassport.Domain;

/// <summary>How much each selection criterion counts. Only the proportions matter.</summary>
public sealed record Weights(int Reliability, int Experience, int Fit, int Availability, int Briefing, int Fairness)
{
    public static Weights Default { get; } = new(
        Reliability: 30,
        Experience: 20,
        Fit: 20,
        Availability: 15,
        Briefing: 5,
        Fairness: 10);
}
