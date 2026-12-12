using System.Globalization;

using RooPassport.Domain.Entities;

namespace RooPassport.Api.Shifts;

/// <summary>Builds the Skills Relay for a task: from the event's published programme, or else from the roster.</summary>
internal static class Relays
{
    private const string CheckInRole = "Check-in";
    private const string FloorRole = "Floor";
    private const string PracticeIntro = "Practise the tasks on your role card.";

    /// <summary>What goes wrong at a role's station, and who to take it to.</summary>
    private sealed record Situation(string Label, string Feedback);

    private static readonly Dictionary<string, Situation> Situations = new()
    {
        [CheckInRole] = new("Guest missing from the list", "Ask the organiser or check-in lead to verify the booking."),
        [FloorRole] = new("Walkway blocked", "Notify the floor lead and keep the route clear if it is safe."),
    };

    // For a role an organiser created by hand, which has no situation of its own.
    private static readonly Situation GenericSituation = new(
        "Something unexpected comes up",
        "Ask the organiser or your role lead before acting on your own.");

    public static BriefingResponse BriefingFor(Posting posting, PostingTask task)
    {
        var scenarios = task.Scenarios
            .Select(scenario => new ScenarioResponse(scenario.Prompt, scenario.Options, scenario.Answer, scenario.Coaching))
            .ToList();

        // A relay written from the published programme is about the registration desk, so the floor role keeps
        // the one built from the roster.
        if (posting.PublishedRelay is { } published && task.RoleName != FloorRole)
        {
            return new BriefingResponse(
                task.Title,
                task.Duties,
                scenarios,
                [.. published.Rounds.Select(ToResponse)],
                published.Intro,
                [.. published.Links.Select(link => new RelayLinkResponse(link.Label, link.Url))]);
        }

        List<RelayRoundResponse> rounds = [StationRound(posting, task)];
        if (TimelineRound(posting, task) is { } timeline)
        {
            rounds.Insert(0, timeline);
        }

        return new BriefingResponse(task.Title, task.Duties, scenarios, rounds, PracticeIntro, []);
    }

    private static RelayRoundResponse ToResponse(RelayRound round) => new(
        round.Key,
        round.Title,
        round.Instruction,
        [.. round.Destinations.Select(destination => new RelayDestinationResponse(destination.Key, destination.Label))],
        [
            .. round.Cards.Select(card => new RelayCardResponse(
                card.Key,
                card.Label,
                card.Detail,
                card.Destination,
                card.Feedback)),
        ]);

    /// <summary>The times of the shift as a round of the relay: each card goes on the time it happens.</summary>
    private static RelayRoundResponse? TimelineRound(Posting posting, PostingTask task)
    {
        var main = posting.Slots.FirstOrDefault(slot => slot.IsMain);
        if (main is null)
        {
            return null;
        }

        (string Id, TimeOnly Time, string Label, string Detail, string Feedback)[] all =
        [
            ("arrive", posting.MeetTime, "Meet your team", task.MeetingPlace,
                $"Volunteers meet at {Clock(posting.MeetTime)}, before the event starts."),
            ("start", main.StartTime, "Main event starts", "Guests are arriving",
                $"The main event starts at {Clock(main.StartTime)}."),
            ("end", main.EndTime, "Main event finishes", "Hand over before you leave",
                $"The main event finishes at {Clock(main.EndTime)}."),
        ];
        // Two moments at the same time would make two identical destinations, so only the first is kept.
        var moments = all.DistinctBy(moment => moment.Time).ToList();

        return new RelayRoundResponse(
            "timeline",
            "Build your shift timeline",
            "Put each card on the time it happens.",
            [.. moments.Select(moment => new RelayDestinationResponse(moment.Id, Clock(moment.Time)))],
            // Handed over out of order, so the timeline has to be worked out.
            [
                .. moments
                    .OrderBy(moment => moment.Label, StringComparer.InvariantCulture)
                    .Select(moment => new RelayCardResponse(
                        moment.Id,
                        moment.Label,
                        moment.Detail,
                        moment.Id,
                        moment.Feedback)),
            ]);
    }

    /// <summary>What to do at the start of the shift, when something goes wrong, and at the end.</summary>
    private static RelayRoundResponse StationRound(Posting posting, PostingTask task)
    {
        var situation = Situations.GetValueOrDefault(task.RoleName, GenericSituation);
        return new RelayRoundResponse(
            "station",
            $"Run your station: {task.Title}",
            "Route each situation to the right next step.",
            [
                new("station", task.MeetingPlace),
                new("lead", "Ask the lead"),
                new("finish", "End of shift"),
            ],
            [
                new("start", "Start the shift", $"Meet your team at {Clock(posting.MeetTime)}", "station",
                    "Start at the meeting place for your role."),
                new("exception", situation.Label, "A colleague asks you to handle the issue", "lead",
                    situation.Feedback),
                new("handover", "Close the station", "Your team is ready to pack down", "finish",
                    "Hand over any open issues before packing down."),
            ]);
    }

    /// <summary>"6:00 pm" from 18:00, as the frontend writes times.</summary>
    private static string Clock(TimeOnly time) =>
        time.ToString("h:mm", CultureInfo.InvariantCulture) + (time.Hour < 12 ? " am" : " pm");
}
