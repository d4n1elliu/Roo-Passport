using Microsoft.EntityFrameworkCore;

using RooPassport.Api.Auth;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Postings;

internal static class WeightsEndpoints
{
    public static void MapWeights(this IEndpointRouteBuilder app)
    {
        var weights = app.MapGroup("/postings/{postingId:guid}/weights").RequireAuthorization(Policies.Organiser);
        weights.MapGet(string.Empty, GetAsync);
        weights.MapPut(string.Empty, ReplaceAsync);
    }

    private static async Task<IResult> GetAsync(
        Guid postingId,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var posting = await database.Postings
            .AsNoTracking()
            .SingleOrDefaultAsync(posting => posting.Id == postingId, cancellationToken);
        return posting is null ? Problems.NotFound("posting") : TypedResults.Ok(posting.Weights);
    }

    private static async Task<IResult> ReplaceAsync(
        Guid postingId,
        WeightsRequest request,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var posting = await database.Postings.SingleOrDefaultAsync(posting => posting.Id == postingId, cancellationToken);
        if (posting is null)
        {
            return Problems.NotFound("posting");
        }

        if (request.ToWeights() is not { } weights)
        {
            return Problems.Invalid("Each weight must be a whole number from 0 to 50.");
        }

        posting.Weights = weights;
        await database.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(weights);
    }
}
