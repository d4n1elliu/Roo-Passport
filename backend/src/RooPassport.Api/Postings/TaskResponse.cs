using RooPassport.Domain;

namespace RooPassport.Api.Postings;

/// <param name="SeatsFilled">Seats that have a volunteer offered, confirmed or checked in.</param>
/// <param name="IneligibleReason">Why the signed-in volunteer cannot take this task, or null when they can.</param>
internal sealed record TaskResponse(
    Guid Id,
    string RoleName,
    string Title,
    string Summary,
    string Skill,
    Gate Gate,
    IList<string> Duties,
    string MeetingPlace,
    int Seats,
    int SeatsFilled,
    int ApplicantCount,
    string? IneligibleReason);
