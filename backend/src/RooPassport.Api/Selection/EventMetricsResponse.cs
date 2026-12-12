using RooPassport.Api.Shifts;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Selection;

/// <param name="Seats">Across every task.</param>
/// <param name="Confirmed">Shifts whose briefing is done, including those checked in or verified since.</param>
/// <param name="CheckedIn">Including those verified since.</param>
/// <param name="Hours">From verified shifts only.</param>
/// <param name="Points">From verified shifts only.</param>
/// <param name="Volunteers">One per filled seat, in task order.</param>
/// <param name="NoShows">Volunteers recorded as missing a confirmed shift. They are not repeated in Released.</param>
internal sealed record EventMetricsResponse(
    int Applicants,
    int Seats,
    int SeatsFilled,
    int Confirmed,
    int CheckedIn,
    int Verified,
    double Hours,
    int Points,
    IReadOnlyList<VolunteerActivityResponse> Volunteers,
    IReadOnlyList<string> Released,
    IReadOnlyList<string> NoShows);

/// <param name="Briefing">Null when the task has no quiz or it is not done yet.</param>
/// <param name="Verified">What the organiser recorded when verifying the shift. Null until then.</param>
internal sealed record VolunteerActivityResponse(
    Guid VolunteerId,
    string Name,
    string TaskTitle,
    ShiftStatus Status,
    bool Late,
    BriefingScoreResponse? Briefing,
    VerifiedShiftResponse? Verified);

internal sealed record VerifiedShiftResponse(double Hours, int Points, bool OnTime, bool Mentored, bool Feedback);
