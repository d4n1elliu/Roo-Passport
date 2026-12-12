using RooPassport.Api.Shifts;

namespace RooPassport.Api.Applications;

/// <summary>Where the signed-in volunteer stands with one posting.</summary>
/// <param name="Released">True once they have left a shift here. They cannot apply to this posting again.</param>
/// <param name="NoShow">True when an organiser recorded that they missed a confirmed shift here.</param>
internal sealed record ParticipationResponse(
    ApplicationResponse? Application,
    ShiftResponse? Shift,
    bool Released,
    bool NoShow);
