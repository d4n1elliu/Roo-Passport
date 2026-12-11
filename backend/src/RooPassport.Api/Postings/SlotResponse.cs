namespace RooPassport.Api.Postings;

internal sealed record SlotResponse(Guid Id, string Label, TimeOnly StartTime, TimeOnly EndTime, bool IsMain);
