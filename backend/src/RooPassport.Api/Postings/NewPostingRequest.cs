namespace RooPassport.Api.Postings;

/// <summary>What an organiser enters to open an event for volunteers. Times are local to the venue.</summary>
/// <param name="SetupStartTime">Present when there is setup to help with before the event.</param>
/// <param name="PackdownEndTime">Present when there is pack-down to help with after the event.</param>
internal sealed record NewPostingRequest(
    string? EventName,
    string? Host,
    DateOnly? Date,
    TimeOnly? MeetTime,
    TimeOnly? StartTime,
    TimeOnly? EndTime,
    TimeOnly? SetupStartTime,
    TimeOnly? PackdownEndTime,
    IReadOnlyList<RoleDraft?>? Roles,
    WeightsRequest? Weights,
    bool PrioritiseFirstTimers,
    bool MlaiMembersOnly);
