using RooPassport.Domain.Entities;

namespace RooPassport.Api.Shifts;

/// <param name="OfferReason">Why this volunteer was chosen, with the match score.</param>
/// <param name="PassCode">The code on the volunteer's event pass. Null until the briefing is done.</param>
/// <param name="Briefing">Null until the quiz is done, and for a task that has no quiz.</param>
/// <param name="PointsAwarded">Null until an organiser verifies the shift.</param>
internal sealed record ShiftResponse(
    Guid Id,
    Guid TaskId,
    ShiftStatus Status,
    string OfferReason,
    bool Late,
    LateArrival? LateArrival,
    string? PassCode,
    BriefingScoreResponse? Briefing,
    int? PointsAwarded);
