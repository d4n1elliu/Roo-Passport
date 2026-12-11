namespace RooPassport.Domain;

/// <summary>Why points were added to or taken off a volunteer's balance. The first four are merits.</summary>
public enum LedgerKind
{
    Completion,
    OnTime,
    Mentored,
    Feedback,
    LateRelease,
    LateUnflagged,
    LateReplaced,
    NoShow,
}
