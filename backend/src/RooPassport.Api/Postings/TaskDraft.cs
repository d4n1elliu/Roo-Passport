using RooPassport.Domain;

namespace RooPassport.Api.Postings;

/// <summary>
/// A task as an organiser writes it, before it belongs to a posting. Sent when opening a posting and returned in a
/// role template. Any field may be missing from a request.
/// </summary>
internal sealed record TaskDraft(
    string? Title,
    string? Summary,
    string? Skill,
    Gate? Gate,
    int? Seats,
    IReadOnlyList<string?>? Duties);
