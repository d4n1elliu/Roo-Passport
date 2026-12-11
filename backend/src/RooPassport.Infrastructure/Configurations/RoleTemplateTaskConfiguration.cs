using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class RoleTemplateTaskConfiguration : IEntityTypeConfiguration<RoleTemplateTask>
{
    public void Configure(EntityTypeBuilder<RoleTemplateTask> builder) =>
        builder.ToTable(table => table.HasCheckConstraint("ck_role_template_tasks_seats", "seats >= 1"));
}
