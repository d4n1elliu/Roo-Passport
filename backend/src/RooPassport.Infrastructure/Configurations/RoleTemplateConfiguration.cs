using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class RoleTemplateConfiguration : IEntityTypeConfiguration<RoleTemplate>
{
    public void Configure(EntityTypeBuilder<RoleTemplate> builder)
    {
        // Saving a role as a template replaces the template with the same name.
        builder.HasIndex(template => template.Name).IsUnique();
        builder.HasMany(template => template.Tasks).WithOne().HasForeignKey(task => task.RoleTemplateId);
    }
}
