namespace RooPassport.Domain;

/// <summary>Raw counts for one volunteer across every event they have signed up for.</summary>
public sealed record History(
    int Committed,
    int Attended,
    int OnTime,
    int Released,
    double Hours,
    IReadOnlyCollection<BriefingResult> Briefings);
