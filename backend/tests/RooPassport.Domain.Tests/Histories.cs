namespace RooPassport.Domain.Tests;

internal static class Histories
{
    public static History None { get; } = new(Committed: 0, Attended: 0, OnTime: 0, Released: 0, Hours: 0, Briefings: []);
}
