namespace RooPassport.Domain;

/// <summary>What is known about one applicant for one task when it is scored.</summary>
public sealed record Applicant(
    Metrics Metrics,
    Preference Preference,
    bool HasSkill,
    int WindowsCovered,
    int WindowsTotal,
    bool CoversMainWindow,
    int DaysWaiting);
