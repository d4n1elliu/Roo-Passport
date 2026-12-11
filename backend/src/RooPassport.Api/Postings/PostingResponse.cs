namespace RooPassport.Api.Postings;

internal sealed record PostingResponse(
    Guid Id,
    string EventName,
    string Host,
    DateOnly? Date,
    Uri? ListingUrl,
    TimeOnly MeetTime,
    double Hours,
    IReadOnlyList<SlotResponse> Slots,
    IReadOnlyList<TaskResponse> Tasks,
    bool PrioritiseFirstTimers,
    bool MlaiMembersOnly);
