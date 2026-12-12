using System.Text.Json.Serialization;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Api.Selection;

/// <param name="Rank">From 1.</param>
/// <param name="ScoredTask">The task this row is scored against: the one asked for, or the applicant's own choice.</param>
/// <param name="EligibleTasks">Every task at the posting they are eligible for, chosen or not.</param>
/// <param name="History">Verified shifts at any event, newest first.</param>
internal sealed record LeaderboardRowResponse(
    int Rank,
    Guid VolunteerId,
    string Name,
    int DaysWaiting,
    bool Prioritised,
    TaskRef ScoredTask,
    TaskRef ChosenTask,
    IReadOnlyList<TaskRef> AlsoTasks,
    IReadOnlyList<TaskRef> EligibleTasks,
    IReadOnlyList<string> SlotLabels,
    int Total,
    CriterionScores Scores,
    ApplicantMetricsResponse Metrics,
    ReliabilityTier Reliability,
    IReadOnlyList<PastShiftResponse> History,
    IReadOnlyList<string> VerifiedSkills,
    StandingResponse Standing);

internal sealed record TaskRef(Guid Id, string Title);

/// <summary>The three rates are null when there is no history to divide by.</summary>
internal sealed record ApplicantMetricsResponse(
    int Events,
    double Hours,
    int Committed,
    int Attended,
    int Released,
    int NoShows,
    double? ShowUp,
    double? Punctuality,
    double? BriefingAverage);

internal sealed record PastShiftResponse(string EventName, string TaskTitle);

/// <summary>What an organiser can do about one applicant right now.</summary>
internal enum StandingKind
{
    CanOffer,
    HasShift,
    Released,
    NoShow,
    Ineligible,
    TaskFilled,
}

/// <summary>Only the fields its kind has are sent: a held shift's task and status, or the reason for being ineligible.</summary>
internal sealed record StandingResponse(
    StandingKind Kind,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? TaskTitle = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] ShiftStatus? Status = null,
    [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Reason = null);
