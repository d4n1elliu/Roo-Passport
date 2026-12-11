namespace RooPassport.Domain;

/// <summary>What an applicant is ranked on.</summary>
/// <param name="Total">Match score out of 100.</param>
/// <param name="Prioritised">True for applicants the posting puts ahead of the rest, whatever their score.</param>
public sealed record Ranked(string Name, int Total, int DaysWaiting, bool Prioritised);
