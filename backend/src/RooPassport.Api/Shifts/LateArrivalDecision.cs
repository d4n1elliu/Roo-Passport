namespace RooPassport.Api.Shifts;

/// <summary>The organiser's answer to a late arrival: keep the volunteer's place, or offer it to the next person.</summary>
internal enum LateArrivalDecision
{
    Wait,
    Replace,
}

internal sealed record LateArrivalDecisionRequest(LateArrivalDecision? Decision);
