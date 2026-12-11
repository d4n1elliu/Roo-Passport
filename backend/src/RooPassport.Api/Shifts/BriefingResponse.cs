namespace RooPassport.Api.Shifts;

/// <param name="Duties">What the volunteer is asked to do, read first when the task has no quiz.</param>
/// <param name="Relay">The Skills Relay: rounds of cards to drag onto the right destination.</param>
/// <param name="RelayIntro">One sentence shown before the relay starts, saying what it is built from.</param>
/// <param name="RelayLinks">The organiser's own pages the relay draws on. Empty when it is built from the roster.</param>
internal sealed record BriefingResponse(
    string TaskTitle,
    IList<string> Duties,
    IReadOnlyList<ScenarioResponse> Scenarios,
    IReadOnlyList<RelayRoundResponse> Relay,
    string RelayIntro,
    IReadOnlyList<RelayLinkResponse> RelayLinks);

/// <param name="Answer">Index of the right option.</param>
internal sealed record ScenarioResponse(string Prompt, IList<string> Options, int Answer, string Coaching);

internal sealed record RelayLinkResponse(string Label, Uri Url);

internal sealed record RelayRoundResponse(
    string Id,
    string Title,
    string Instruction,
    IReadOnlyList<RelayDestinationResponse> Destinations,
    IReadOnlyList<RelayCardResponse> Cards);

internal sealed record RelayDestinationResponse(string Id, string Label);

/// <param name="Destination">The id of the one destination this card belongs on.</param>
/// <param name="Feedback">Shown when the card is put on the wrong destination.</param>
internal sealed record RelayCardResponse(string Id, string Label, string Detail, string Destination, string Feedback);
