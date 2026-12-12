using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Volunteers;

/// <summary>A volunteer's portable record.</summary>
/// <param name="PassportCode">Their own code, which an organiser scans to add them to an event's applicants.</param>
/// <param name="Points">The balance of the ledger.</param>
/// <param name="Tier">Null below the first tier.</param>
/// <param name="NextTier">Null at the top tier.</param>
/// <param name="NoShowEvents">Events where an organiser recorded a no-show, oldest first.</param>
/// <param name="Records">Verified shifts, oldest first.</param>
/// <param name="Ledger">Every merit and demerit, oldest first.</param>
internal sealed record PassportResponse(
    string Name,
    Avatar Avatar,
    string MemberNo,
    string PassportCode,
    int Points,
    double Hours,
    string? Tier,
    Tier? NextTier,
    IReadOnlyList<Tier> Tiers,
    IReadOnlyList<BadgeResponse> Badges,
    PracticeSummaryResponse Practice,
    IReadOnlyList<SkillResponse> Skills,
    ReliabilityTier Reliability,
    IReadOnlyList<string> NoShowEvents,
    IReadOnlyList<PassportRecordResponse> Records,
    IReadOnlyList<BriefingRecordResponse> Briefings,
    IReadOnlyList<LedgerEntryResponse> Ledger);

/// <param name="How">What earns the badge.</param>
internal sealed record BadgeResponse(BadgeId Id, string Name, string How, bool Earned, BadgeProgressResponse Progress);

/// <param name="Count">Never passes the goal. The badge is earned when they are equal.</param>
internal sealed record BadgeProgressResponse(int Count, int Goal);

/// <param name="Verified">True when the skill was used on a verified shift.</param>
internal sealed record SkillResponse(string Name, bool Verified);

/// <param name="Stamp">True for a shift recorded by the Shift Missions scenario.</param>
internal sealed record PassportRecordResponse(
    string EventName,
    DateOnly? Date,
    string TaskTitle,
    double Hours,
    int Points,
    bool OnTime,
    bool Mentored,
    bool Feedback,
    bool Stamp);

internal sealed record BriefingRecordResponse(string EventName, string TaskTitle, int Score, int OutOf);

/// <param name="Points">Positive for a merit and negative for a demerit.</param>
/// <param name="Balance">The volunteer's points after the entry.</param>
internal sealed record LedgerEntryResponse(
    string EventName,
    DateOnly? Date,
    int Points,
    int Balance,
    string Reason,
    LedgerSource Source);
