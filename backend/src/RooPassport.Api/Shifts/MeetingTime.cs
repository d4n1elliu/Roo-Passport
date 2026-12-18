using RooPassport.Domain.Entities;

namespace RooPassport.Api.Shifts;

internal static class MeetingTime
{
    // A posting's times are local to the venue, and every venue so far is in Sydney.
    private static readonly TimeZoneInfo VenueTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Australia/Sydney");

    /// <summary>The date and time at the venue.</summary>
    public static DateTime VenueNow(DateTimeOffset now) => TimeZoneInfo.ConvertTime(now, VenueTimeZone).DateTime;

    /// <summary>Hours from now until the volunteers meet, or null when the event has no published date.</summary>
    public static double? HoursUntil(Posting posting, DateTimeOffset now)
    {
        if (posting.Date is not { } date)
        {
            return null;
        }

        var local = date.ToDateTime(posting.MeetTime);
        var meeting = new DateTimeOffset(local, VenueTimeZone.GetUtcOffset(local));
        return (meeting - now).TotalHours;
    }
}
