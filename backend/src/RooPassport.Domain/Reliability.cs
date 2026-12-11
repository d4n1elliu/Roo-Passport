namespace RooPassport.Domain;

public static class Reliability
{
    private const int ConsistentMinOutcomes = 3;

    // On time for at least two of every three recorded outcomes.
    private const int ConsistentOnTimeNumerator = 2;
    private const int ConsistentOnTimeDenominator = 3;

    /// <summary>
    /// How dependable a volunteer's record is. Only shifts where attendance was recorded count: those attended and
    /// confirmed no-shows. Released spots and unanswered offers are left out, so handing a place back early costs
    /// nothing.
    /// </summary>
    public static ReliabilityTier TierFor(int attended, int onTime, int noShows)
    {
        var outcomes = attended + noShows;
        if (outcomes == 0)
        {
            return ReliabilityTier.New;
        }

        var mostlyOnTime = onTime * ConsistentOnTimeDenominator >= outcomes * ConsistentOnTimeNumerator;
        return outcomes >= ConsistentMinOutcomes && mostlyOnTime ? ReliabilityTier.Consistent : ReliabilityTier.Building;
    }
}
