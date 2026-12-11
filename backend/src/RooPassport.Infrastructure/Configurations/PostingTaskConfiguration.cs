using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure.Configurations;

internal sealed class PostingTaskConfiguration : IEntityTypeConfiguration<PostingTask>
{
    public void Configure(EntityTypeBuilder<PostingTask> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint("ck_posting_tasks_seats", "seats >= 1"));

        // A task's quiz is only ever read whole, so its questions are kept as one JSON document.
        builder.OwnsMany(task => task.Scenarios, scenarios => scenarios.ToJson());
    }
}
