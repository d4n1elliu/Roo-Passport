using RooPassport.Api.Postings;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class OffersEndpoints
{
    private const string TopReason = "Top of the leaderboard for this task";
    private const string PickedReason = "Chosen by the organiser from the leaderboard";
    private const string OutsideReason = "Chosen by the organiser, outside their task choices";
    private const string InvitedReason = "Direct invitation from the organiser";

    public static async Task<IResult> OfferAsync(
        Guid postingId,
        OfferRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        if (request is not { TaskId: { } taskId, VolunteerId: { } volunteerId })
        {
            return Problems.Invalid("Say which task to offer and to whom.");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        var task = posting.Tasks.SingleOrDefault(task => task.Id == taskId);
        var volunteer = board.FindVolunteer(volunteer => volunteer.Id == volunteerId);
        if (task is null || volunteer is null)
        {
            return Problems.NotFound("task or volunteer");
        }

        var ranked = board.Candidates(task);
        var invited = board.Invitable(task).Contains(volunteer);
        var applied = ranked.Any(candidate => candidate.Volunteer == volunteer);
        if (!board.HasOpenSeat(task) || !(applied || invited))
        {
            return Problems.Conflict($"{volunteer.Name} can no longer be offered {task.Title}.");
        }

        var why = invited ? InvitedReason
            : !(board.ApplicationOf(volunteer)?.Chose(task.Id) ?? false) ? OutsideReason
            : ranked[0].Volunteer == volunteer ? TopReason
            : PickedReason;
        var made = board.Offer(task, volunteer, why);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Json(ToResponse(board, task, made), statusCode: StatusCodes.Status201Created);
    }

    public static async Task<IResult> OfferSuggestedAsync(
        Guid postingId,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        List<OfferResponse> offers = [];
        foreach (var task in posting.Tasks)
        {
            // Ranked again after each offer, so nobody is offered two shifts.
            while (board.HasOpenSeat(task) && board.Candidates(task) is [var top, ..])
            {
                offers.Add(ToResponse(board, task, board.Offer(task, top.Volunteer, TopReason)));
            }
        }

        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(new SuggestedOffersResponse(offers));
    }

    private static OfferResponse ToResponse(SelectionBoard board, PostingTask task, Shift made) =>
        new(task.Title, board.Volunteer(made.UserId).Name, made.Score);
}
