using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class ApplicationConfiguration : IEntityTypeConfiguration<Application>
{
    public void Configure(EntityTypeBuilder<Application> builder)
    {
        builder.HasIndex(application => new { application.PostingId, application.UserId }).IsUnique();
        builder.HasOne<Posting>().WithMany().HasForeignKey(application => application.PostingId);
        builder.HasOne<User>().WithMany().HasForeignKey(application => application.UserId);
        builder.HasOne<PostingTask>().WithMany().HasForeignKey(application => application.TaskId);
        builder.HasMany(application => application.AlsoTasks).WithMany().UsingEntity(
            "application_also_tasks",
            join => join.HasOne(typeof(PostingTask)).WithMany().HasForeignKey("TaskId"),
            join => join.HasOne(typeof(Application)).WithMany().HasForeignKey("ApplicationId"));
        builder.HasMany(application => application.Slots).WithMany().UsingEntity(
            "application_slots",
            join => join.HasOne(typeof(PostingSlot)).WithMany().HasForeignKey("SlotId"),
            join => join.HasOne(typeof(Application)).WithMany().HasForeignKey("ApplicationId"));
    }
}
