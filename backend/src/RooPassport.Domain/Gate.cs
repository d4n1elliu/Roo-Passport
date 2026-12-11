namespace RooPassport.Domain;

/// <summary>Who a task is open to. Eligibility is a gate, not a score: it never changes a ranking, only who is in it.</summary>
public enum Gate
{
    Open,
    LeadExperience,
    FirstTimer,
}
