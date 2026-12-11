namespace RooPassport.Api.Postings;

/// <param name="SaveAsTemplate">Keeps this role as a template, replacing any template with the same name.</param>
internal sealed record RoleDraft(string? Name, string? MeetingPlace, IReadOnlyList<TaskDraft?>? Tasks, bool SaveAsTemplate);
