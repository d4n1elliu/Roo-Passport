using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class BriefingScoreConfiguration : IEntityTypeConfiguration<BriefingScore>
{
    public void Configure(EntityTypeBuilder<BriefingScore> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("ck_briefing_scores_score", "score >= 0 AND out_of >= 1"));
        builder.HasOne<User>().WithMany().HasForeignKey(score => score.UserId);
        builder.HasOne<Posting>().WithMany().HasForeignKey(score => score.PostingId).OnDelete(DeleteBehavior.SetNull);
    }
}
