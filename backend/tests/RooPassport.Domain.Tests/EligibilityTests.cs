namespace RooPassport.Domain.Tests;

public sealed class EligibilityTests
{
    private static string? Newcomer(Gate gate, bool membersOnly = false, bool mlaiMember = true, int shifts = 0) =>
        Eligibility.IneligibleReason(gate, membersOnly, leadExperience: false, mlaiMember, shifts);

    private static string? ExperiencedLead(Gate gate) =>
        Eligibility.IneligibleReason(gate, mlaiMembersOnly: false, leadExperience: true, mlaiMember: true, verifiedShifts: 5);

    [Fact]
    public void Anyone_can_take_an_open_task()
    {
        Assert.Null(Newcomer(Gate.Open));
        Assert.Null(ExperiencedLead(Gate.Open));
    }

    [Fact]
    public void Lead_tasks_are_kept_for_volunteers_with_lead_experience()
    {
        Assert.Equal("Needs lead experience", Newcomer(Gate.LeadExperience));
        Assert.Null(ExperiencedLead(Gate.LeadExperience));
    }

    [Fact]
    public void First_timer_tasks_are_kept_for_volunteers_with_no_verified_shifts()
    {
        Assert.Null(Newcomer(Gate.FirstTimer));
        Assert.Equal("Newcomer place", Newcomer(Gate.FirstTimer, shifts: 1));
    }

    [Fact]
    public void A_members_only_posting_is_kept_for_MLAI_community_members()
    {
        Assert.Null(Newcomer(Gate.Open, membersOnly: true));
        Assert.Equal("MLAI community members only", Newcomer(Gate.Open, membersOnly: true, mlaiMember: false));
    }

    [Fact]
    public void Membership_is_not_asked_for_unless_the_posting_is_restricted()
    {
        Assert.Null(Newcomer(Gate.Open, mlaiMember: false));
    }
}
