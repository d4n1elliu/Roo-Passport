using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

internal static class DemoRelay
{
    /// <summary>
    /// The relay for AI Engineer Sydney, written from the conference's published programme. Times and speakers are
    /// the organiser's, as published on 11 December 2026; the guests are made up.
    /// </summary>
    public static PublishedRelay AiEngineerSydney() => new()
    {
        Intro = "Set up the opening timeline and route guests using the real conference programme.",
        Links =
        [
            new()
            {
                Label = "Official programme",
                Url = new Uri("https://webdirections.org/ai-engineer/schedule/?schedule_view=list"),
            },
            new()
            {
                Label = "Pass types",
                Url = new Uri("https://register.webdirections.org/ai-engineer-sydney-2026"),
            },
        ],
        Rounds =
        [
            new()
            {
                Key = "timeline",
                Title = "Build the opening timeline",
                Instruction = "Put each event card into its published time slot.",
                Destinations =
                [
                    new() { Key = "doors", Label = "8:00 am" },
                    new() { Key = "welcome", Label = "9:30 am" },
                    new() { Key = "keynote", Label = "9:35 am" },
                ],
                Cards =
                [
                    new()
                    {
                        Key = "keynote",
                        Label = "First keynote",
                        Detail = "AI Systems Engineering · Shawn Wang",
                        Destination = "keynote",
                        Feedback = "The first keynote starts five minutes after the welcome.",
                    },
                    new()
                    {
                        Key = "badge",
                        Label = "Doors and badges",
                        Detail = "Registration and badge collection",
                        Destination = "doors",
                        Feedback = "The official programme opens registration at 8:00 am.",
                    },
                    new()
                    {
                        Key = "welcome",
                        Label = "Conference welcome",
                        Detail = "Opening remarks · John Allsopp",
                        Destination = "welcome",
                        Feedback = "The conference welcome starts at 9:30 am.",
                    },
                ],
            },
            new()
            {
                Key = "desk",
                Title = "Run the registration desk",
                Instruction = "Route each simulated guest to the right next step.",
                Destinations =
                [
                    new() { Key = "registration", Label = "Registration desk" },
                    new() { Key = "conference", Label = "Opening programme" },
                    new() { Key = "workshop", Label = "Workshop day · 9 Dec" },
                ],
                Cards =
                [
                    new()
                    {
                        Key = "arriving",
                        Label = "Unbadged attendee",
                        Detail = "“I’ve just arrived. Where do I collect my badge?”",
                        Destination = "registration",
                        Feedback = "The published programme identifies registration as the place to collect badges.",
                    },
                    new()
                    {
                        Key = "session",
                        Label = "Conference attendee",
                        Detail = "“I have my badge. Where do I find the 9:30 welcome?”",
                        Destination = "conference",
                        Feedback = "Use the opening programme to direct attendees to the welcome.",
                    },
                    new()
                    {
                        Key = "workshop",
                        Label = "Workshop-only attendee",
                        Detail = "“Does my workshop pass say Monday or Wednesday?”",
                        Destination = "workshop",
                        Feedback = "The separate workshop day is Wednesday 9 December.",
                    },
                ],
            },
        ],
    };
}
