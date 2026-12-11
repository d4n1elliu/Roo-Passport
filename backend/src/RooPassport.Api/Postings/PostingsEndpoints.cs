using System.Security.Claims;

using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Postings;

internal static class PostingsEndpoints
{
    public static void MapPostings(this IEndpointRouteBuilder app)
    {
        app.MapGet("/postings", ListAsync);
        app.MapPost("/postings", CreateAsync).RequireAuthorization(Policies.Organiser);
        app.MapGet("/postings/{postingId:guid}", GetAsync).RequireAuthorization(Policies.Volunteer);
    }

    private static async Task<IResult> ListAsync(RooPassportDbContext database, CancellationToken cancellationToken) =>
        TypedResults.Ok(await database.Postings
            .OrderBy(posting => posting.CreatedAt)
            .Select(posting => new PostingSummary(posting.Id, posting.EventName))
            .ToListAsync(cancellationToken));

    private static async Task<IResult> CreateAsync(
        NewPostingRequest request,
        RooPassportDbContext database,
        TimeProvider time,
        CancellationToken cancellationToken)
    {
        if (NewPostingMapper.Map(request, time.GetUtcNow()) is not var (posting, templates))
        {
            return Problems.Invalid("Check the event details, roles and tasks.");
        }

        // A saved role replaces the template with the same name, whatever its capitals. The last one sent wins.
        var saved = templates
            .GroupBy(template => template.Name, StringComparer.OrdinalIgnoreCase)
            .Select(sameName => sameName.Last())
            .ToList();
        var existing = await database.RoleTemplates.ToListAsync(cancellationToken);
        database.RoleTemplates.RemoveRange(existing.Where(template =>
            saved.Any(replacement => replacement.Name.Equals(template.Name, StringComparison.OrdinalIgnoreCase))));
        database.RoleTemplates.AddRange(saved);
        database.Postings.Add(posting);
        await database.SaveChangesAsync(cancellationToken);

        return TypedResults.Json(
            new PostingSummary(posting.Id, posting.EventName),
            statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> GetAsync(
        Guid postingId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var posting = await database.Postings
            .AsNoTracking()
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .SingleOrDefaultAsync(posting => posting.Id == postingId, cancellationToken);
        if (posting is null)
        {
            return Problems.NotFound("posting");
        }

        var userId = principal.UserId();
        var volunteer = await database.VolunteerProfiles
            .Where(profile => profile.UserId == userId)
            .Select(profile => new { profile.LeadExperience, profile.MlaiMember })
            .SingleAsync(cancellationToken);
        var history = await VolunteerHistory.LoadAsync(database, userId, cancellationToken);
        var seatsFilled = await CountByTaskAsync(
            database.Shifts.Where(shift => shift.PostingId == postingId).Select(shift => shift.TaskId),
            cancellationToken);
        var applicants = await CountByTaskAsync(
            database.Applications.Where(application => application.PostingId == postingId).Select(a => a.TaskId),
            cancellationToken);

        return TypedResults.Ok(new PostingResponse(
            posting.Id,
            posting.EventName,
            posting.Host,
            posting.Date,
            posting.ListingUrl,
            posting.MeetTime,
            posting.Hours,
            [.. posting.Slots.Select(slot => new SlotResponse(slot.Id, slot.Label, slot.StartTime, slot.EndTime, slot.IsMain))],
            [
                .. posting.Tasks.Select(task => new TaskResponse(
                    task.Id,
                    task.RoleName,
                    task.Title,
                    task.Summary,
                    task.Skill,
                    task.Gate,
                    task.Duties,
                    task.MeetingPlace,
                    task.Seats,
                    seatsFilled.GetValueOrDefault(task.Id),
                    applicants.GetValueOrDefault(task.Id),
                    Eligibility.IneligibleReason(
                        task.Gate,
                        posting.MlaiMembersOnly,
                        volunteer.LeadExperience,
                        volunteer.MlaiMember,
                        Metrics.From(history).Events))),
            ],
            posting.PrioritiseFirstTimers,
            posting.MlaiMembersOnly));
    }

    private static Task<Dictionary<Guid, int>> CountByTaskAsync(
        IQueryable<Guid> taskIds,
        CancellationToken cancellationToken) =>
        taskIds
            .GroupBy(taskId => taskId)
            .Select(sameTask => new { TaskId = sameTask.Key, Count = sameTask.Count() })
            .ToDictionaryAsync(counted => counted.TaskId, counted => counted.Count, cancellationToken);
}
