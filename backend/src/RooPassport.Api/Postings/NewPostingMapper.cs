using RooPassport.Domain.Entities;

namespace RooPassport.Api.Postings;

/// <summary>Turns what an organiser entered into a posting, refusing anything missing or out of range.</summary>
internal static class NewPostingMapper
{
    private const int ShortText = 80;
    private const int LongText = 240;
    private const int MaxSeats = 50;
    private const double HalfHoursPerHour = 2;

    /// <summary>
    /// The posting, with the roles the organiser asked to keep as templates, or null when the request is not valid.
    /// </summary>
    public static (Posting Posting, IReadOnlyList<RoleTemplate> Templates)? Map(
        NewPostingRequest request,
        DateTimeOffset now)
    {
        if (request is not
            {
                Date: { } date,
                MeetTime: { } meetTime,
                StartTime: { } startTime,
                EndTime: { } endTime,
                Roles: { Count: > 0 } roles,
            }
            || Clean(request.EventName, ShortText) is not { } eventName
            || Clean(request.Host, ShortText) is not { } host
            || request.Weights?.ToWeights() is not { } weights
            || endTime <= startTime
            || request.SetupStartTime >= startTime
            || request.PackdownEndTime <= endTime)
        {
            return null;
        }

        List<PostingTask> tasks = [];
        List<RoleTemplate> templates = [];
        foreach (var role in roles)
        {
            if (role is not { Tasks: { Count: > 0 } drafts }
                || Clean(role.Name, ShortText) is not { } roleName
                || Clean(role.MeetingPlace, ShortText) is not { } meetingPlace)
            {
                return null;
            }

            List<PostingTask> roleTasks = [];
            foreach (var draft in drafts)
            {
                if (ToTask(draft, roleName, meetingPlace, tasks.Count + roleTasks.Count) is not { } task)
                {
                    return null;
                }

                roleTasks.Add(task);
            }

            tasks.AddRange(roleTasks);
            if (role.SaveAsTemplate)
            {
                templates.Add(ToTemplate(roleName, meetingPlace, roleTasks));
            }
        }

        var firstStart = request.SetupStartTime ?? startTime;
        var lastEnd = request.PackdownEndTime ?? endTime;
        var posting = new Posting
        {
            CreatedAt = now,
            EventName = eventName,
            Host = host,
            Date = date,
            MeetTime = meetTime,
            // The length of a shift that covers every slot, to the nearest half hour.
            Hours = Math.Round((lastEnd - firstStart).TotalHours * HalfHoursPerHour, MidpointRounding.AwayFromZero)
                / HalfHoursPerHour,
            Weights = weights,
            PrioritiseFirstTimers = request.PrioritiseFirstTimers,
            MlaiMembersOnly = request.MlaiMembersOnly,
            Slots = [.. Slots(startTime, endTime, request.SetupStartTime, request.PackdownEndTime)],
            Tasks = tasks,
        };
        return (posting, templates);
    }

    /// <summary>Setup and pack-down become slots only when their times were given.</summary>
    private static IEnumerable<PostingSlot> Slots(TimeOnly start, TimeOnly end, TimeOnly? setupStart, TimeOnly? packdownEnd)
    {
        var position = 0;
        if (setupStart is { } setup)
        {
            yield return Slot(position++, "Setup", setup, start, isMain: false);
        }

        yield return Slot(position++, "Main event", start, end, isMain: true);
        if (packdownEnd is { } packdown)
        {
            yield return Slot(position, "Pack-down", end, packdown, isMain: false);
        }
    }

    private static PostingSlot Slot(int position, string label, TimeOnly start, TimeOnly end, bool isMain) => new()
    {
        Position = position,
        Label = label,
        StartTime = start,
        EndTime = end,
        IsMain = isMain,
    };

    private static PostingTask? ToTask(TaskDraft? draft, string roleName, string meetingPlace, int position)
    {
        if (draft is not { Gate: { } gate, Seats: >= 1 and <= MaxSeats and var seats, Duties: { Count: > 0 } points }
            || Clean(draft.Title, ShortText) is not { } title
            || Clean(draft.Summary, LongText) is not { } summary
            || Clean(draft.Skill, ShortText) is not { } skill)
        {
            return null;
        }

        List<string> duties = [];
        foreach (var point in points)
        {
            if (Clean(point, LongText) is not { } duty)
            {
                return null;
            }

            duties.Add(duty);
        }

        return new PostingTask
        {
            Position = position,
            RoleName = roleName,
            Title = title,
            Summary = summary,
            Skill = skill,
            Gate = gate,
            Duties = duties,
            MeetingPlace = meetingPlace,
            Seats = seats,
        };
    }

    private static RoleTemplate ToTemplate(string name, string meetingPlace, List<PostingTask> tasks) => new()
    {
        Name = name,
        MeetingPlace = meetingPlace,
        Tasks =
        [
            .. tasks.Select((task, position) => new RoleTemplateTask
            {
                Position = position,
                Title = task.Title,
                Summary = task.Summary,
                Skill = task.Skill,
                Gate = task.Gate,
                Seats = task.Seats,
                Duties = [.. task.Duties],
            }),
        ],
    };

    /// <summary>The text without surrounding spaces, or null when that leaves nothing or more than the limit.</summary>
    private static string? Clean(string? text, int maxLength) =>
        text?.Trim() is { Length: > 0 } trimmed && trimmed.Length <= maxLength ? trimmed : null;
}
