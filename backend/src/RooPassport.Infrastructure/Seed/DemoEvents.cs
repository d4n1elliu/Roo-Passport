using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>
/// Real events, each linking to its organiser's own page. The cover images are the organisers' own and are
/// loaded from their sites, not copied here.
/// </summary>
internal static class DemoEvents
{
    /// <summary>
    /// Luma keeps covers at full size, up to 2813 pixels square and 1.5 MB. Its image service returns one scaled to
    /// the width a card needs on a high-density screen, which is a tenth of the download and far less to decode.
    /// </summary>
    private const string LumaResized =
        "https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=scale-down,quality=75,width=960/uploads/";

    private static Uri LumaCover(string upload) => new(LumaResized + upload);

    public static EventListing[] Create() =>
    [
        new()
        {
            Name = "Hacks of Kindness",
            Kind = EventKind.Hackathon,
            StartDate = new DateOnly(2026, 12, 5),
            EndDate = new DateOnly(2026, 12, 5),
            StartTime = new TimeOnly(9, 0),
            Venue = "UTS Central, Sydney",
            ListingUrl = new Uri("https://mlai.au/kindness"),
            CoverUrl = LumaCover("x8/ca2c5681-3439-47e7-909f-8f011d862886.jpg"),
            CoverBackground = "#00ffd7",
        },
        new()
        {
            Name = "Build AI × NeurIPS: Koalas After Dark",
            Kind = EventKind.Meetup,
            StartDate = new DateOnly(2026, 12, 10),
            EndDate = new DateOnly(2026, 12, 10),
            StartTime = new TimeOnly(18, 0),
            EndTime = new TimeOnly(22, 0),
            Venue = "WILD LIFE Sydney Zoo, Darling Harbour",
            ListingUrl = new Uri("https://luma.com/hxduf68y"),
            CoverUrl = LumaCover("k6/cd84f977-060b-4d0b-9b37-005566c6bfd4.png"),
            CoverBackground = "#191d36",
        },
        new()
        {
            Name = "Beyond Earth · Digital Space Hackathon",
            Kind = EventKind.Hackathon,
            StartDate = new DateOnly(2026, 12, 14),
            EndDate = new DateOnly(2026, 12, 14),
            StartTime = new TimeOnly(8, 30),
            EndTime = new TimeOnly(19, 0),
            Venue = "UTS Tech Lab, Botany",
            ListingUrl = new Uri("https://events.humanitix.com/beyond-earth-digital-space-hackathon"),
            CoverUrl = new Uri(
                "https://images.humanitix.com/i/5f3db76f-be13-42db-be2d-d1a89bbe5071.png@responsive-1600.webp"),
        },
        new()
        {
            Name = "AI Engineer Melbourne 2027",
            Kind = EventKind.Conference,
            StartDate = new DateOnly(2027, 6, 9),
            EndDate = new DateOnly(2027, 6, 10),
            Venue = "Federation Square, Melbourne",
            ListingUrl = new Uri("https://webdirections.org/ai-engineer/"),
            CoverUrl = new Uri("https://webdirections.org/ai-engineer/images/aie-melbourne-2027-social.png?v=3d4c7c0e"),
            CoverBackground = "#000000",
        },
    ];
}
