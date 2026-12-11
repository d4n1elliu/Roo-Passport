using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class ShiftConfiguration : IEntityTypeConfiguration<Shift>
{
    public void Configure(EntityTypeBuilder<Shift> builder)
    {
        builder.HasIndex(shift => new { shift.PostingId, shift.UserId }).IsUnique();
        builder.HasIndex(shift => shift.PassCode).IsUnique();
        builder.HasOne<Posting>().WithMany().HasForeignKey(shift => shift.PostingId);
        builder.HasOne<User>().WithMany().HasForeignKey(shift => shift.UserId);
        builder.HasOne<PostingTask>().WithMany().HasForeignKey(shift => shift.TaskId);
    }
}
