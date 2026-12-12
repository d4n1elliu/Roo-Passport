namespace RooPassport.Api.Applications;

/// <param name="TaskId">The first choice.</param>
/// <param name="AlsoTaskIds">Other tasks at this posting the volunteer would take if offered. May be empty.</param>
/// <param name="BriefingAcknowledged">Must be true: the volunteer confirms they have read the briefing.</param>
internal sealed record ApplicationRequest(
    Guid? TaskId,
    IReadOnlyList<Guid>? AlsoTaskIds,
    IReadOnlyList<Guid>? SlotIds,
    bool BriefingAcknowledged);
