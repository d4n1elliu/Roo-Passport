using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Selection;

/// <summary>The organiser's view of one posting: who holds each task and who could be offered the open ones.</summary>
internal sealed record RosterResponse(
    Guid PostingId,
    string EventName,
    DateOnly? Date,
    int ApplicantCount,
    IReadOnlyList<RosterTaskResponse> Tasks,
    bool PrioritiseFirstTimers,
    bool MlaiMembersOnly);

/// <param name="Shifts">One per seat that has a volunteer.</param>
/// <param name="Candidates">Applicants who could be offered an open seat now, best match first. Empty once full.</param>
/// <param name="Invitable">Eligible volunteers who have not applied, by name. Empty once full.</param>
internal sealed record RosterTaskResponse(
    Guid Id,
    string Title,
    Gate Gate,
    int Seats,
    IReadOnlyList<RosterShiftResponse> Shifts,
    IReadOnlyList<RosterCandidateResponse> Candidates,
    IReadOnlyList<VolunteerRef> Invitable);

internal sealed record RosterShiftResponse(
    Guid Id,
    string VolunteerName,
    ShiftStatus Status,
    string OfferReason,
    bool Late,
    LateArrival? LateArrival);

/// <param name="Chosen">False when the task is not one the applicant said they would take.</param>
internal sealed record RosterCandidateResponse(Guid VolunteerId, string Name, int Total, bool Chosen);

internal sealed record VolunteerRef(Guid VolunteerId, string Name);
