namespace RooPassport.Domain;

/// <summary>
/// What a volunteer's history adds up to. The three rates are null when there is no history to divide by.
/// </summary>
public sealed record Metrics(
    int Events,
    double Hours,
    int Committed,
    int Attended,
    int OnTime,
    int Released,
    int NoShows,
    double? ShowUp,
    double? Punctuality,
    double? BriefingAverage)
{
    public static Metrics From(History history)
    {
        ArgumentNullException.ThrowIfNull(history);
        var (committed, attended, onTime, released, hours, briefings) = history;
        return new Metrics(
            Events: attended,
            Hours: hours,
            Committed: committed,
            Attended: attended,
            OnTime: onTime,
            Released: released,
            // A commitment that was neither attended nor released ahead of time is a no-show.
            NoShows: Math.Max(0, committed - attended - released),
            ShowUp: committed > 0 ? (double)attended / committed : null,
            Punctuality: attended > 0 ? (double)onTime / attended : null,
            // Each quiz counts the same however many questions it had.
            BriefingAverage: briefings.Count > 0
                ? briefings.Average(briefing => (double)briefing.Score / briefing.OutOf)
                : null);
    }
}
