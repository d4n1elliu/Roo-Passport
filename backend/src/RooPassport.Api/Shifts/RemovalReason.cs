namespace RooPassport.Api.Shifts;

/// <summary>
/// Why an organiser takes a volunteer off a shift: the briefing was never finished, or they did not turn up for a
/// confirmed shift.
/// </summary>
internal enum RemovalReason
{
    IncompleteBriefing,
    NoShow,
}

internal sealed record RemovalRequest(RemovalReason? Reason);
