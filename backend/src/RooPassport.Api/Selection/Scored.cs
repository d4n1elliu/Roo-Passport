using RooPassport.Domain;

namespace RooPassport.Api.Selection;

/// <param name="Total">The match score out of 100.</param>
/// <param name="Prioritised">True when the posting puts first-timers first and this volunteer is one.</param>
internal sealed record Scored(BoardVolunteer Volunteer, int Total, CriterionScores Scores, bool Prioritised)
{
    public Ranked Rank => new(Volunteer.Name, Total, Volunteer.DaysWaiting, Prioritised);
}
