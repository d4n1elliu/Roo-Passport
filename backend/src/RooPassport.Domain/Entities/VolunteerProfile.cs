namespace RooPassport.Domain.Entities;

public sealed class VolunteerProfile
{
    public Guid UserId { get; init; }

    public required Avatar Avatar { get; set; }

    public required string Blurb { get; set; }

    /// <summary>The number in the volunteer's personal Passport code.</summary>
    public required string MemberNo { get; init; }

    public required int DaysWaiting { get; set; }

    public required bool LeadExperience { get; set; }

    /// <summary>Whether they belong to the MLAI community, for postings restricted to its members.</summary>
    public required bool MlaiMember { get; set; }

    public IList<string> Skills { get; init; } = [];

    // Commitments from before this app kept shift records. Later ones are counted from the records themselves.
    public int TrackCommitted { get; init; }

    public int TrackAttended { get; init; }

    public int TrackOnTime { get; init; }

    public int TrackReleased { get; init; }
}
