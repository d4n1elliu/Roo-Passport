namespace RooPassport.Api.Shifts;

/// <param name="ReplacedBy">The volunteer the place was offered to next, or null when nobody eligible was waiting.</param>
/// <param name="PointsDeducted">Points taken off for a late release. 0 when the release cost nothing.</param>
internal sealed record ReleaseResponse(string? ReplacedBy, int PointsDeducted);
