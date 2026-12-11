namespace RooPassport.Api.Shifts;

/// <param name="VolunteerName">The volunteer the organiser's decision was about.</param>
/// <param name="ReplacedBy">The volunteer now offered the place, or null when nobody is.</param>
internal sealed record HandoverResponse(string VolunteerName, string? ReplacedBy);
