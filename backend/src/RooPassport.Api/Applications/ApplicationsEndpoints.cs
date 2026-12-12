using System.Security.Claims;

using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Api.Shifts;
using RooPassport.Api.Volunteers;
using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Applications;

internal static class ApplicationsEndpoints
{
    public static void MapApplications(this IEndpointRouteBuilder app)
    {
        var posting = app.MapGroup("/postings/{postingId:guid}").RequireAuthorization(Policies.Volunteer);
        posting.MapGet("/participation", GetParticipationAsync);
        posting.MapPost("/applications", ApplyAsync);
        posting.MapDelete("/applications/mine", WithdrawAsync);
    }

    private static async Task<IResult> GetParticipationAsync(
        Guid postingId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var posting = await LoadAsync(database, postingId, cancellationToken);
        if (posting is null)
        {
            return Problems.NotFound("posting");
        }

        var userId = principal.UserId();
        var application = await database.Applications
            .AsNoTracking()
            .Include(application => application.AlsoTasks)
            .Include(application => application.Slots)
            .SingleOrDefaultAsync(a => a.PostingId == postingId && a.UserId == userId, cancellationToken);
        var shift = await database.Shifts
            .AsNoTracking()
            .SingleOrDefaultAsync(shift => shift.PostingId == postingId && shift.UserId == userId, cancellationToken);
        var departure = await database.Departures
            .AsNoTracking()
            .SingleOrDefaultAsync(d => d.PostingId == postingId && d.UserId == userId, cancellationToken);

        return TypedResults.Ok(new ParticipationResponse(
            application is null ? null : ToResponse(posting, application),
            shift is null ? null : await ShiftResponses.CreateAsync(database, shift, cancellationToken),
            Released: departure is not null,
            NoShow: departure is { NoShow: true }));
    }

    private static async Task<IResult> ApplyAsync(
        Guid postingId,
        ApplicationRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var posting = await LoadAsync(database, postingId, cancellationToken);
        if (posting is null)
        {
            return Problems.NotFound("posting");
        }

        if (request is not
            {
                TaskId: { } taskId,
                AlsoTaskIds: { } alsoTaskIds,
                SlotIds: { Count: > 0 } slotIds,
                BriefingAcknowledged: true,
            })
        {
            return Problems.Invalid("Check the task, briefing box and availability.");
        }

        var task = posting.Tasks.SingleOrDefault(task => task.Id == taskId);
        // Kept in the posting's own order, whatever order the boxes were ticked in.
        var slots = posting.Slots.Where(slot => slotIds.Contains(slot.Id)).ToList();
        var alsoTasks = posting.Tasks.Where(other => other.Id != taskId && alsoTaskIds.Contains(other.Id)).ToList();
        var alsoKnown = alsoTaskIds.All(id => posting.Tasks.Any(other => other.Id == id));
        if (task is null || !alsoKnown || slots.Count != slotIds.Count)
        {
            return Problems.NotFound("task or time");
        }

        var userId = principal.UserId();
        if (await database.Departures.AnyAsync(d => d.PostingId == postingId && d.UserId == userId, cancellationToken))
        {
            return Problems.Conflict("You released your spot at this event.");
        }

        if (await database.Applications.AnyAsync(a => a.PostingId == postingId && a.UserId == userId, cancellationToken)
            || await database.Shifts.AnyAsync(s => s.PostingId == postingId && s.UserId == userId, cancellationToken))
        {
            return Problems.Conflict("You have already applied for this event.");
        }

        var volunteer = await database.VolunteerProfiles
            .AsNoTracking()
            .SingleAsync(profile => profile.UserId == userId, cancellationToken);
        var verifiedShifts = Metrics.From(await VolunteerHistory.LoadAsync(database, userId, cancellationToken)).Events;
        var blocked = alsoTasks
            .Prepend(task)
            .Select(chosen => Eligibility.IneligibleReason(
                chosen.Gate,
                posting.MlaiMembersOnly,
                volunteer.LeadExperience,
                volunteer.MlaiMember,
                verifiedShifts))
            .FirstOrDefault(reason => reason is not null);
        if (blocked is not null)
        {
            return Problems.Conflict($"{blocked}.");
        }

        var application = new Application
        {
            PostingId = postingId,
            UserId = userId,
            TaskId = taskId,
            AlsoTasks = alsoTasks,
            Slots = slots,
        };
        database.Applications.Add(application);
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Json(ToResponse(posting, application), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> WithdrawAsync(
        Guid postingId,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (!await database.Postings.AnyAsync(posting => posting.Id == postingId, cancellationToken))
        {
            return Problems.NotFound("posting");
        }

        var userId = principal.UserId();
        await database.Applications
            .Where(application => application.PostingId == postingId && application.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    private static Task<Posting?> LoadAsync(
        RooPassportDbContext database,
        Guid postingId,
        CancellationToken cancellationToken) =>
        database.Postings
            .Include(posting => posting.Slots.OrderBy(slot => slot.Position))
            .Include(posting => posting.Tasks.OrderBy(task => task.Position))
            .SingleOrDefaultAsync(posting => posting.Id == postingId, cancellationToken);

    private static ApplicationResponse ToResponse(Posting posting, Application application) => new(
        application.TaskId,
        [.. posting.Tasks.Select(task => task.Id).Where(id => application.AlsoTasks.Any(also => also.Id == id))],
        [.. posting.Slots.Select(slot => slot.Id).Where(id => application.Slots.Any(slot => slot.Id == id))]);
}
