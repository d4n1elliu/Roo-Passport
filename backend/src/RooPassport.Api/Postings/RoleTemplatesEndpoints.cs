using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Postings;

internal static class RoleTemplatesEndpoints
{
    public static void MapRoleTemplates(this IEndpointRouteBuilder app) =>
        app.MapGet("/role-templates", ListAsync).RequireAuthorization(Policies.Organiser);

    private static async Task<IResult> ListAsync(RooPassportDbContext database, CancellationToken cancellationToken)
    {
        var templates = await database.RoleTemplates
            .AsNoTracking()
            .Include(template => template.Tasks.OrderBy(task => task.Position))
            .OrderBy(template => template.Name)
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(templates.Select(template => new RoleTemplateResponse(
            template.Id,
            template.Name,
            template.MeetingPlace,
            [
                .. template.Tasks.Select(task => new TaskDraft(
                    task.Title,
                    task.Summary,
                    task.Skill,
                    task.Gate,
                    task.Seats,
                    [.. task.Duties])),
            ])));
    }
}
