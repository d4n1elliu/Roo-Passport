using RooPassport.Api.Selection;

namespace RooPassport.Api.Demo;

/// <summary>The cast and details of the scripted Shift Missions scenario. Times are local to the venue.</summary>
/// <param name="LateTime">When a volunteer who cannot make the meeting time says they can arrive.</param>
/// <param name="Buddy">Who holds the place when the scenario starts.</param>
/// <param name="Waitlist">Who is offered the place next, in order.</param>
internal sealed record MissionResponse(
    string EventName,
    Uri ListingUrl,
    string TaskTitle,
    IReadOnlyList<string> Duties,
    string MeetingPlace,
    TimeOnly MeetTime,
    TimeOnly LateTime,
    double Hours,
    string LeadName,
    VolunteerRef Buddy,
    IReadOnlyList<VolunteerRef> Waitlist);
