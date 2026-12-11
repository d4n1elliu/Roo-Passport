namespace RooPassport.Api.Postings;

/// <summary>Just enough of a posting to list it and choose it.</summary>
internal sealed record PostingSummary(Guid Id, string EventName);
