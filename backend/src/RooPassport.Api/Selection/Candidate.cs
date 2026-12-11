namespace RooPassport.Api.Selection;

/// <summary>An applicant who could be offered a task right now.</summary>
/// <param name="Total">Their match score for that task, out of 100.</param>
internal sealed record Candidate(Guid UserId, string Name, int Total);
