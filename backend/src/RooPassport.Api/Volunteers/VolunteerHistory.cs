using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Volunteers;

/// <summary>
/// What volunteers have committed to and done: their track record from before the app kept shift records, plus
/// every shift verified, released or missed since.
/// </summary>
internal static class VolunteerHistory
{
    public static async Task<History> LoadAsync(
        RooPassportDbContext database,
        Guid userId,
        CancellationToken cancellationToken) =>
        (await LoadAsync(database, only: userId, cancellationToken))[userId];

    /// <summary>The history of every volunteer, by user id.</summary>
    public static Task<Dictionary<Guid, History>> LoadAllAsync(
        RooPassportDbContext database,
        CancellationToken cancellationToken) =>
        LoadAsync(database, only: null, cancellationToken);

    private static async Task<Dictionary<Guid, History>> LoadAsync(
        RooPassportDbContext database,
        Guid? only,
        CancellationToken cancellationToken)
    {
        var tracks = await database.VolunteerProfiles
            .Where(profile => only == null || profile.UserId == only)
            .Select(profile => new
            {
                profile.UserId,
                profile.TrackCommitted,
                profile.TrackAttended,
                profile.TrackOnTime,
                profile.TrackReleased,
            })
            .ToListAsync(cancellationToken);
        var records = (await database.ShiftRecords
            .Where(record => only == null || record.UserId == only)
            .Select(record => new { record.UserId, SinceTrack = record.PostingId != null, record.OnTime, record.Hours })
            .ToListAsync(cancellationToken))
            .ToLookup(record => record.UserId);
        var departures = (await database.Departures
            .Where(departure => only == null || departure.UserId == only)
            .Select(departure => new { departure.UserId, departure.NoShow })
            .ToListAsync(cancellationToken))
            .ToLookup(departure => departure.UserId, departure => departure.NoShow);
        var briefings = (await database.BriefingScores
            .Where(score => only == null || score.UserId == only)
            .OrderBy(score => score.Id)
            .Select(score => new { score.UserId, Result = new BriefingResult(score.Score, score.OutOf) })
            .ToListAsync(cancellationToken))
            .ToLookup(score => score.UserId, score => score.Result);

        return tracks.ToDictionary(track => track.UserId, track =>
        {
            // Records from before the app kept postings are already counted in the track.
            var verified = records[track.UserId].Where(record => record.SinceTrack).ToList();
            var left = departures[track.UserId].ToList();
            return new History(
                Committed: track.TrackCommitted + verified.Count + left.Count,
                Attended: track.TrackAttended + verified.Count,
                OnTime: track.TrackOnTime + verified.Count(record => record.OnTime),
                // A no-show is a commitment that was neither attended nor released, which is how the rules count one.
                Released: track.TrackReleased + left.Count(noShow => !noShow),
                Hours: records[track.UserId].Sum(record => record.Hours),
                Briefings: [.. briefings[track.UserId]]);
        });
    }
}
