namespace RooPassport.Api.Volunteers;

/// <summary>One finished run of the Doors Open practice game: whole seconds, at least 1, and retries.</summary>
internal sealed record PracticeRunRequest(int? Seconds, int? Retries);

/// <param name="Latest">Null until the first run.</param>
internal sealed record PracticeSummaryResponse(int Runs, PracticeRunResponse? Latest);

internal sealed record PracticeRunResponse(int Seconds, int Retries);
