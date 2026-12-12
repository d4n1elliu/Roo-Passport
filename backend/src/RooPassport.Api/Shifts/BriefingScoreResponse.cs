namespace RooPassport.Api.Shifts;

/// <summary>Quiz questions right on the first try, out of how many there were.</summary>
internal sealed record BriefingScoreResponse(int Score, int OutOf);
