using RooPassport.Domain;

namespace RooPassport.Api.Selection;

/// <summary>What selection needs to know about one volunteer, whichever posting is being looked at.</summary>
internal sealed record BoardVolunteer(
    Guid Id,
    string Name,
    string MemberNo,
    int DaysWaiting,
    bool LeadExperience,
    bool MlaiMember,
    IList<string> Skills,
    Metrics Metrics);
