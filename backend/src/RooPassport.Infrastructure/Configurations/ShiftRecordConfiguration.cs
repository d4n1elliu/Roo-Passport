using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class ShiftRecordConfiguration : IEntityTypeConfiguration<ShiftRecord>
{
    public void Configure(EntityTypeBuilder<ShiftRecord> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(record => record.UserId);

        // A record outlives its posting: it carries its own copy of the event and task details.
        builder.HasOne<Posting>().WithMany().HasForeignKey(record => record.PostingId).OnDelete(DeleteBehavior.SetNull);
    }
}
