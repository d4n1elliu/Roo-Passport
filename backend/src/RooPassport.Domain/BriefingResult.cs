namespace RooPassport.Domain;

/// <summary>One briefing played: scenarios right on the first try, and how many there were.</summary>
public sealed record BriefingResult(int Score, int OutOf);
