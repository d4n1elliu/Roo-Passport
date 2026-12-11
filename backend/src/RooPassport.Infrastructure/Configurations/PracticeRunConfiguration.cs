using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class PracticeRunConfiguration : IEntityTypeConfiguration<PracticeRun>
{
    public void Configure(EntityTypeBuilder<PracticeRun> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("ck_practice_runs_result", "seconds >= 1 AND retries >= 0"));
        builder.HasOne<User>().WithMany().HasForeignKey(run => run.UserId);
    }
}
