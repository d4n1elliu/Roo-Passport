using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Seed;

/// <summary>The demo's fictional people: six volunteers and one organiser.</summary>
internal static class DemoPeople
{
    public const string Maya = "maya";
    public const string Alex = "alex";
    public const string Sam = "sam";
    public const string Ellie = "ellie";
    public const string Jordan = "jordan";
    public const string Aria = "aria";
    public const string Priya = "priya";

    public static Dictionary<string, User> Create() => new()
    {
        [Maya] = Volunteer(
            Maya, "Maya Patel", Avatar.Coral, "Newcomer", "0428", daysWaiting: 28, leadExperience: false,
            mlaiMember: true, ["Guest welcome"], committed: 0, attended: 0, onTime: 0, released: 0),
        [Alex] = Volunteer(
            Alex, "Alex Chen", Avatar.Teal, "Check-in lead", "0107", daysWaiting: 6, leadExperience: true,
            mlaiMember: false, ["Team coordination", "Guest welcome"], committed: 5, attended: 5, onTime: 5, released: 0),
        [Sam] = Volunteer(
            Sam, "Sam Nguyen", Avatar.Yellow, "Newcomer", "0431", daysWaiting: 12, leadExperience: false,
            mlaiMember: true, ["Guest welcome"], committed: 0, attended: 0, onTime: 0, released: 0),
        [Ellie] = Volunteer(
            Ellie, "Ellie Martin", Avatar.Blue, "Returning", "0215", daysWaiting: 21, leadExperience: false,
            mlaiMember: true, ["Event operations"], committed: 4, attended: 3, onTime: 3, released: 1),
        [Jordan] = Volunteer(
            Jordan, "Jordan Lee", Avatar.Orange, "Returning", "0302", daysWaiting: 9, leadExperience: false,
            mlaiMember: true, ["Event operations", "Guest welcome"], committed: 5, attended: 2, onTime: 1, released: 1),
        [Aria] = Volunteer(
            Aria, "Aria Wilson", Avatar.Pink, "Returning", "0188", daysWaiting: 15, leadExperience: false,
            mlaiMember: true, ["Event operations"], committed: 4, attended: 4, onTime: 3, released: 0),
        [Priya] = new User { Email = EmailOf(Priya), Name = "Priya Nair", Role = UserRole.Organiser },
    };

    private static string EmailOf(string key) => $"{key}@example.org";

    private static User Volunteer(
        string key,
        string name,
        Avatar avatar,
        string blurb,
        string memberNo,
        int daysWaiting,
        bool leadExperience,
        bool mlaiMember,
        string[] skills,
        int committed,
        int attended,
        int onTime,
        int released) => new()
        {
            Email = EmailOf(key),
            Name = name,
            Role = UserRole.Volunteer,
            Profile = new VolunteerProfile
            {
                Avatar = avatar,
                Blurb = blurb,
                MemberNo = memberNo,
                DaysWaiting = daysWaiting,
                LeadExperience = leadExperience,
                MlaiMember = mlaiMember,
                Skills = [.. skills],
                TrackCommitted = committed,
                TrackAttended = attended,
                TrackOnTime = onTime,
                TrackReleased = released,
            },
        };
}
