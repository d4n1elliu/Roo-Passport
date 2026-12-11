using System.Globalization;

namespace RooPassport.Domain;

public static class Ranking
{
    /// <summary>
    /// Prioritised applicants first, then the higher score. Ties go to whoever has waited longer, then by name so
    /// the order is stable.
    /// </summary>
    public static IComparer<Ranked> Order { get; } = Comparer<Ranked>.Create(Compare);

    private static int Compare(Ranked a, Ranked b)
    {
        var byPriority = b.Prioritised.CompareTo(a.Prioritised);
        if (byPriority != 0)
        {
            return byPriority;
        }

        var byTotal = b.Total.CompareTo(a.Total);
        if (byTotal != 0)
        {
            return byTotal;
        }

        var byWaiting = b.DaysWaiting.CompareTo(a.DaysWaiting);
        if (byWaiting != 0)
        {
            return byWaiting;
        }

        // Names sort as a reader expects, not by character code, to match the frontend's localeCompare.
        return CultureInfo.InvariantCulture.CompareInfo.Compare(a.Name, b.Name);
    }
}
