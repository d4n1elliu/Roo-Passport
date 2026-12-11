namespace RooPassport.Api.Auth;

/// <summary>The names of the authorization policies for endpoints open to one role only.</summary>
internal static class Policies
{
    public const string Volunteer = "volunteer";
    public const string Organiser = "organiser";
}
