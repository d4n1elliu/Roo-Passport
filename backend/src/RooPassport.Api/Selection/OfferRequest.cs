namespace RooPassport.Api.Selection;

internal sealed record OfferRequest(Guid? TaskId, Guid? VolunteerId);

/// <param name="Score">The volunteer's match score for the task when the offer was made, out of 100.</param>
internal sealed record OfferResponse(string TaskTitle, string VolunteerName, int Score);

internal sealed record SuggestedOffersResponse(IReadOnlyList<OfferResponse> Offers);
