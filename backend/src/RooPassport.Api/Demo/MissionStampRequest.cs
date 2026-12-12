namespace RooPassport.Api.Demo;

internal sealed record MissionStampRequest(Guid? VolunteerId, bool? OnTime);

/// <summary>The volunteer's Passport totals once the stamp is counted.</summary>
internal sealed record MissionStampResponse(int Points, string? Tier);
