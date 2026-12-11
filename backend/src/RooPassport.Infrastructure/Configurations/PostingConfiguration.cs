using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class PostingConfiguration : IEntityTypeConfiguration<Posting>
{
    private const int MaxWeight = 50;

    private static readonly string[] WeightColumns =
        ["reliability", "experience", "fit", "availability", "briefing", "fairness"];

    public void Configure(EntityTypeBuilder<Posting> builder)
    {
        builder.ComplexProperty(posting => posting.Weights);
        builder.ToTable(table =>
        {
            foreach (var column in WeightColumns)
            {
                table.HasCheckConstraint(
                    $"ck_postings_weights_{column}",
                    $"weights_{column} BETWEEN 0 AND {MaxWeight}");
            }
        });

        // The relay is only ever read and written whole, so it is kept as one JSON document.
        builder.OwnsOne(posting => posting.PublishedRelay, relay =>
        {
            relay.ToJson();
            relay.OwnsMany(published => published.Links);
            relay.OwnsMany(published => published.Rounds, round =>
            {
                round.OwnsMany(played => played.Destinations);
                round.OwnsMany(played => played.Cards);
            });
        });

        builder.HasMany(posting => posting.Slots).WithOne().HasForeignKey(slot => slot.PostingId);
        builder.HasMany(posting => posting.Tasks).WithOne().HasForeignKey(task => task.PostingId);
    }
}
