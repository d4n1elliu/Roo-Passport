namespace RooPassport.Api.Selection;

/// <param name="PassCode">The code on the volunteer's event pass, as scanned or typed.</param>
internal sealed record CheckInRequest(string? PassCode);

internal sealed record CheckInResponse(string VolunteerName, string TaskTitle);
