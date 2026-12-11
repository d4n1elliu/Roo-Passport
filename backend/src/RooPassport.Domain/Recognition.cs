namespace RooPassport.Domain;

/// <summary>What the organiser ticked when verifying one shift.</summary>
public sealed record Recognition(bool OnTime, bool Mentored, bool Feedback);
