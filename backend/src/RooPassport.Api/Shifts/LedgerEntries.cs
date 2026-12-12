using RooPassport.Domain;
using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Shifts;

internal static class LedgerEntries
{
    /// <summary>Records merits or demerits a volunteer earned at a posting, in the order given.</summary>
    public static void Add(
        RooPassportDbContext database,
        Guid userId,
        Posting posting,
        LedgerSource source,
        params IEnumerable<LedgerKind> kinds) =>
        database.LedgerEntries.AddRange(kinds.Select(kind => new LedgerEntry
        {
            UserId = userId,
            EventName = posting.EventName,
            Date = posting.Date,
            Kind = kind,
            Source = source,
        }));
}
