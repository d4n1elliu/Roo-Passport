using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class DepartureConfiguration : IEntityTypeConfiguration<Departure>
{
    public void Configure(EntityTypeBuilder<Departure> builder)
    {
        builder.HasKey(departure => new { departure.PostingId, departure.UserId });
        builder.HasOne<Posting>().WithMany().HasForeignKey(departure => departure.PostingId);
        builder.HasOne<User>().WithMany().HasForeignKey(departure => departure.UserId);
    }
}
