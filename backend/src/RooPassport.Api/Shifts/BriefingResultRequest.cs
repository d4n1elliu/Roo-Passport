namespace RooPassport.Api.Shifts;

/// <param name="Score">Quiz questions answered correctly on the first try.</param>
internal sealed record BriefingResultRequest(int? Score);
