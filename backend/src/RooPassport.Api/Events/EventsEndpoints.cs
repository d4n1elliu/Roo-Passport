using Microsoft.EntityFrameworkCore;

using RooPassport.Infrastructure;

namespace RooPassport.Api.Events;

internal static class EventsEndpoints
{
    public static void MapEvents(this IEndpointRouteBuilder app) => app.MapGet("/events", ListAsync);

    private static async Task<IResult> ListAsync(RooPassportDbContext database, CancellationToken cancellationToken) =>
        TypedResults.Ok(await database.EventListings
            .OrderBy(listing => listing.StartDate)
            .ThenBy(listing => listing.Name)
            .Select(listing => new EventResponse(
                listing.Id,
                listing.Name,
                listing.Kind,
                listing.StartDate,
                listing.EndDate,
                listing.StartTime,
                listing.EndTime,
                listing.Venue,
                listing.ListingUrl,
                listing.CoverUrl,
                listing.CoverBackground))
            .ToListAsync(cancellationToken));
}
