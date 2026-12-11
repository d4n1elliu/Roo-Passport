using RooPassport.Domain;

namespace RooPassport.Api.Postings;

internal sealed record WeightsRequest(
    int? Reliability,
    int? Experience,
    int? Fit,
    int? Availability,
    int? Briefing,
    int? Fairness)
{
    private const int MaxWeight = 50;

    /// <summary>The weights, or null when one is missing or outside 0 to 50.</summary>
    public Weights? ToWeights() =>
        this is
        {
            Reliability: >= 0 and <= MaxWeight and var reliability,
            Experience: >= 0 and <= MaxWeight and var experience,
            Fit: >= 0 and <= MaxWeight and var fit,
            Availability: >= 0 and <= MaxWeight and var availability,
            Briefing: >= 0 and <= MaxWeight and var briefing,
            Fairness: >= 0 and <= MaxWeight and var fairness,
        }
            ? new Weights(reliability, experience, fit, availability, briefing, fairness)
            : null;
}
