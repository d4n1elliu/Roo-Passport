namespace RooPassport.Api.Applications;

/// <param name="AlsoTaskIds">In the posting's own task order.</param>
/// <param name="SlotIds">In the posting's own slot order.</param>
internal sealed record ApplicationResponse(Guid TaskId, IReadOnlyList<Guid> AlsoTaskIds, IReadOnlyList<Guid> SlotIds);
