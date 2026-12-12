using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Postings;
using RooPassport.Api.Shifts;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Selection;

internal static class EventMetricsEndpoint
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
        var briefings = await database.BriefingScores
            .Where(score => score.PostingId == postingId)
            .OrderBy(score => score.Id)
            .ToListAsync(cancellationToken);
        var records = await database.ShiftRecords
            .Where(record => record.PostingId == postingId)
            .OrderBy(record => record.Id)
            .ToListAsync(cancellationToken);

        var volunteers = posting.Tasks
            .SelectMany(task => board.Shifts
                .Where(shift => shift.TaskId == task.Id)
                .Select(shift => new VolunteerActivityResponse(
                    shift.UserId,
                    board.Volunteer(shift.UserId).Name,
                    task.Title,
                    shift.Status,
                    shift.Late,
                    briefings.Find(score => score.UserId == shift.UserId) is { } briefing
                        ? new BriefingScoreResponse(briefing.Score, briefing.OutOf)
                        : null,
                    records.Find(record => record.UserId == shift.UserId) is { } record
                        ? new VerifiedShiftResponse(
                            record.Hours,
                            Points.For(new Recognition(record.OnTime, record.Mentored, record.Feedback)),
                            record.OnTime,
                            record.Mentored,
                            record.Feedback)
                        : null)))
            .ToList();
        int CountIn(params ShiftStatus[] statuses) => volunteers.Count(volunteer => statuses.Contains(volunteer.Status));

        return TypedResults.Ok(new EventMetricsResponse(
            Applicants: board.ApplicantCount,
            Seats: posting.Tasks.Sum(task => task.Seats),
            SeatsFilled: volunteers.Count,
            Confirmed: CountIn(ShiftStatus.Confirmed, ShiftStatus.CheckedIn, ShiftStatus.Verified),
            CheckedIn: CountIn(ShiftStatus.CheckedIn, ShiftStatus.Verified),
            Verified: CountIn(ShiftStatus.Verified),
            Hours: volunteers.Sum(volunteer => volunteer.Verified?.Hours ?? 0),
            Points: volunteers.Sum(volunteer => volunteer.Verified?.Points ?? 0),
            volunteers,
            Released: board.NamesOfLeavers(noShow: false),
            NoShows: board.NamesOfLeavers(noShow: true)));
    }
}
