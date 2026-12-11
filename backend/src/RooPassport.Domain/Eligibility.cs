namespace RooPassport.Domain;

public static class Eligibility
{
    /// <summary>A first-timer has no verified shift yet.</summary>
    public static bool IsFirstTimer(int verifiedShifts) => verifiedShifts == 0;

    /// <summary>Why a volunteer cannot take a task, in words shown to them, or null when they can.</summary>
    public static string? IneligibleReason(
        Gate gate,
        bool mlaiMembersOnly,
        bool leadExperience,
        bool mlaiMember,
        int verifiedShifts)
    {
        if (mlaiMembersOnly && !mlaiMember)
        {
            return "MLAI community members only";
        }

        return gate switch
        {
            Gate.LeadExperience when !leadExperience => "Needs lead experience",
            Gate.FirstTimer when !IsFirstTimer(verifiedShifts) => "Newcomer place",
            _ => null,
        };
    }
}
