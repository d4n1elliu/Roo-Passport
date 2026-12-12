using RooPassport.Domain;

namespace RooPassport.Api.Selection;

/// <summary>A scanned volunteer to add to the posting's applicants, with at least one task and one time.</summary>
internal sealed record IntakeRequest(string? PassportCode, IReadOnlyList<Guid>? TaskIds, IReadOnlyList<Guid>? SlotIds);

internal sealed record IntakeResponse(string VolunteerName);

/// <param name="Returning">True when the volunteer has at least one verified shift.</param>
internal sealed record IntakePreviewResponse(
    string PassportCode,
    string Name,
    bool Returning,
    ReliabilityTier Reliability,
    IReadOnlyList<IntakeTaskResponse> Tasks,
    IReadOnlyList<IntakeSlotResponse> Slots);

/// <param name="IneligibleReason">Why this volunteer cannot take the task, or null when they can.</param>
internal sealed record IntakeTaskResponse(Guid Id, string Title, string? IneligibleReason);

internal sealed record IntakeSlotResponse(Guid Id, string Label, bool IsMain);
