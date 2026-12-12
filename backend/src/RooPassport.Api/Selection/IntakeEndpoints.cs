using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Postings;
using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

/// <summary>Adding a volunteer to a posting's applicants at the desk, from their personal Passport code.</summary>
internal static class IntakeEndpoints
{
    // Starts every personal Passport code, which is how a scanner tells one from an event pass.
    private const string PassportCodePrefix = "VP-ID-";

    public static async Task<IResult> PreviewAsync(
        Guid postingId,
        string passportCode,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        if (WithPassportCode(board, passportCode) is not { } volunteer)
        {
            return Problems.NotFound("volunteer profile for that Passport code");
        }

        if (Block(board, volunteer) is { } blocked)
        {
            return Problems.Conflict(blocked);
        }

        var metrics = volunteer.Metrics;
        return TypedResults.Ok(new IntakePreviewResponse(
            PassportCodePrefix + volunteer.MemberNo,
            volunteer.Name,
            Returning: await database.ShiftRecords.AnyAsync(record => record.UserId == volunteer.Id, cancellationToken),
            Reliability.TierFor(metrics.Attended, metrics.OnTime, metrics.NoShows),
            [.. posting.Tasks.Select(task => new IntakeTaskResponse(task.Id, task.Title, board.IneligibleReason(volunteer, task)))],
            [.. posting.Slots.Select(slot => new IntakeSlotResponse(slot.Id, slot.Label, slot.IsMain))]));
    }

    public static async Task<IResult> AddAsync(
        Guid postingId,
        IntakeRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (await database.FindPostingAsync(postingId, cancellationToken) is not { } posting)
        {
            return Problems.NotFound("posting");
        }

        if (request is not { PassportCode: { } passportCode, TaskIds: { Count: > 0 } taskIds, SlotIds: { Count: > 0 } slotIds })
        {
            return Problems.Invalid("Choose at least one task and one time.");
        }

        var board = await SelectionBoard.LoadAsync(database, posting, cancellationToken);
        if (WithPassportCode(board, passportCode) is not { } volunteer)
        {
            return Problems.NotFound("volunteer profile for that Passport code");
        }

        if (Block(board, volunteer) is { } blocked)
        {
            return Problems.Conflict(blocked);
        }

        // Kept in the posting's own order, whatever order the boxes were ticked in.
        var tasks = posting.Tasks.Where(task => taskIds.Contains(task.Id)).ToList();
        var slots = posting.Slots.Where(slot => slotIds.Contains(slot.Id)).ToList();
        if (tasks is not [var first, .. var others] || tasks.Count != taskIds.Count || slots.Count != slotIds.Count)
        {
            return Problems.NotFound("task or time");
        }

        if (tasks.Select(task => board.IneligibleReason(volunteer, task)).FirstOrDefault(reason => reason is not null) is { } reason)
        {
            return Problems.Conflict($"{reason}.");
        }

        board.Apply(volunteer, first, others, slots);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Json(new IntakeResponse(volunteer.Name), statusCode: StatusCodes.Status201Created);
    }

    /// <summary>Capitals and spaces around the code do not matter.</summary>
    private static BoardVolunteer? WithPassportCode(SelectionBoard board, string code) =>
        board.FindVolunteer(volunteer =>
            string.Equals(PassportCodePrefix + volunteer.MemberNo, code.Trim(), StringComparison.OrdinalIgnoreCase));

    /// <summary>Why a scanned volunteer cannot be added to this posting's applicants, or null when they can.</summary>
    private static string? Block(SelectionBoard board, BoardVolunteer volunteer)
    {
        if (board.HasLeft(volunteer))
        {
            return $"{volunteer.Name} released their spot at this event.";
        }

        return board.ApplicationOf(volunteer) is not null || board.ShiftOf(volunteer) is not null
            ? $"{volunteer.Name} is already on this event's applicant list."
            : null;
    }
}
