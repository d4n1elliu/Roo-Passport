namespace RooPassport.Api.Shifts;

/// <summary>What the organiser ticked when verifying a shift. All three must be sent.</summary>
internal sealed record VerificationRequest(bool? OnTime, bool? Mentored, bool? Feedback);

internal sealed record VerificationResponse(int PointsAwarded);
