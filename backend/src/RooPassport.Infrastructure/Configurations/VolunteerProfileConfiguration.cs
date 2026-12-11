using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class VolunteerProfileConfiguration : IEntityTypeConfiguration<VolunteerProfile>
{
    public void Configure(EntityTypeBuilder<VolunteerProfile> builder)
    {
        builder.HasKey(profile => profile.UserId);
        builder.HasIndex(profile => profile.MemberNo).IsUnique();
    }
}
