using RooPassport.Api.Auth;

namespace RooPassport.Api.Selection;

/// <summary>The organiser's side of one posting: who applied, who to offer a place, and who has arrived.</summary>
internal static class SelectionEndpoints
{
    public static void MapSelection(this IEndpointRouteBuilder app)
    {
        var posting = app.MapGroup("/postings/{postingId:guid}").RequireAuthorization(Policies.Organiser);
        posting.MapGet("/roster", RosterEndpoint.GetAsync);
        posting.MapGet("/leaderboard", LeaderboardEndpoint.GetAsync);
        posting.MapGet("/metrics", EventMetricsEndpoint.GetAsync);
        posting.MapPost("/offers", OffersEndpoints.OfferAsync);
        posting.MapPost("/offers/suggested", OffersEndpoints.OfferSuggestedAsync);
        posting.MapGet("/intake/{passportCode}", IntakeEndpoints.PreviewAsync);
        posting.MapPost("/intake", IntakeEndpoints.AddAsync);
        posting.MapPost("/check-ins", CheckInsEndpoint.CheckInAsync);
    }
}
