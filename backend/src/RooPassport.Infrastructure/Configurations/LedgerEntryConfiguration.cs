using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class LedgerEntryConfiguration : IEntityTypeConfiguration<LedgerEntry>
{
    public void Configure(EntityTypeBuilder<LedgerEntry> builder) =>
        builder.HasOne<User>().WithMany().HasForeignKey(entry => entry.UserId);
}
