using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Volunteers;

internal static class VolunteerHistory
{
    /// <summary>
    /// What a volunteer has committed to and done: their track record from before the app kept shift records, plus
    /// every shift verified, released or missed since.
    /// </summary>
    public static async Task<History> LoadAsync(
        RooPassportDbContext database,
        Guid userId,
        CancellationToken cancellationToken)
    {
        var track = await database.VolunteerProfiles
            .Where(profile => profile.UserId == userId)
            .Select(profile => new
            {
                profile.TrackCommitted,
                profile.TrackAttended,
                profile.TrackOnTime,
                profile.TrackReleased,
            })
            .SingleAsync(cancellationToken);
        var records = await database.ShiftRecords
            .Where(record => record.UserId == userId)
            .Select(record => new { SinceTrack = record.PostingId != null, record.OnTime, record.Hours })
            .ToListAsync(cancellationToken);
        var departures = await database.Departures
            .Where(departure => departure.UserId == userId)
            .Select(departure => departure.NoShow)
            .ToListAsync(cancellationToken);
        var briefings = await database.BriefingScores
            .Where(score => score.UserId == userId)
            .OrderBy(score => score.Id)
            .Select(score => new BriefingResult(score.Score, score.OutOf))
            .ToListAsync(cancellationToken);

        // Records from before the app kept postings are already counted in the track.
        var verified = records.Where(record => record.SinceTrack).ToList();
        return new History(
            Committed: track.TrackCommitted + verified.Count + departures.Count,
            Attended: track.TrackAttended + verified.Count,
            OnTime: track.TrackOnTime + verified.Count(record => record.OnTime),
            // A no-show is a commitment that was neither attended nor released, which is how the rules count one.
            Released: track.TrackReleased + departures.Count(noShow => !noShow),
            Hours: records.Sum(record => record.Hours),
            Briefings: briefings);
    }
}
