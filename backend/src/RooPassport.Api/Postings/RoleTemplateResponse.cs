namespace RooPassport.Api.Postings;

internal sealed record RoleTemplateResponse(Guid Id, string Name, string MeetingPlace, IReadOnlyList<TaskDraft> Tasks);
