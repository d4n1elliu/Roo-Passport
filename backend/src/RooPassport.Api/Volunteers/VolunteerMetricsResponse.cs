namespace RooPassport.Api.Volunteers;

/// <param name="Events">Shifts completed.</param>
/// <param name="ShowUp">0 to 1. Null when there is no history to divide by.</param>
/// <param name="Punctuality">0 to 1. Null when there is no history.</param>
internal sealed record VolunteerMetricsResponse(int Events, double? ShowUp, double? Punctuality);
