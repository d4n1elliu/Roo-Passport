namespace RooPassport.Domain.Entities;

/// <summary>
/// Where a volunteer who can only arrive after the briefing stands: asked until the organiser decides, then
/// waiting if the organiser keeps their place.
/// </summary>
public enum LateArrival
{
    Asked,
    Waiting,
}
