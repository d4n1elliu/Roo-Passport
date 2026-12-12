using RooPassport.Api.Postings;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class RosterEndpoint
{
    public static async Task<IResult> GetAsync(
        Guid postingId,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        return TypedResults.Ok(new RosterResponse(
            posting.Id,
            posting.EventName,
            posting.Date,
            board.ApplicantCount,
            [
                .. posting.Tasks.Select(task => new RosterTaskResponse(
                    task.Id,
                    task.Title,
                    task.Gate,
                    task.Seats,
                    [
                        .. board.Shifts
                            .Where(shift => shift.TaskId == task.Id)
                            .Select(shift => new RosterShiftResponse(
                                shift.Id,
                                board.Volunteer(shift.UserId).Name,
                                shift.Status,
                                shift.OfferReason,
                                shift.Late,
                                shift.LateArrival)),
                    ],
                    board.HasOpenSeat(task)
                        ?
                        [
                            .. board.Candidates(task).Select(scored => new RosterCandidateResponse(
                                scored.Volunteer.Id,
                                scored.Volunteer.Name,
                                scored.Total,
                                Chosen: board.ApplicationOf(scored.Volunteer)?.Chose(task.Id) ?? false)),
                        ]
                        : [],
                    board.HasOpenSeat(task)
                        ? [.. board.Invitable(task).Select(volunteer => new VolunteerRef(volunteer.Id, volunteer.Name))]
                        : [])),
            ],
            posting.PrioritiseFirstTimers,
            posting.MlaiMembersOnly));
    }
}
