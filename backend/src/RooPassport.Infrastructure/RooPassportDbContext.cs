using Microsoft.EntityFrameworkCore;

using RooPassport.Domain;
using RooPassport.Domain.Entities;

namespace RooPassport.Infrastructure;

public sealed class RooPassportDbContext(DbContextOptions<RooPassportDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    public DbSet<Session> Sessions => Set<Session>();

    public DbSet<VolunteerProfile> VolunteerProfiles => Set<VolunteerProfile>();

    public DbSet<EventListing> EventListings => Set<EventListing>();

    public DbSet<Posting> Postings => Set<Posting>();

    public DbSet<PostingSlot> PostingSlots => Set<PostingSlot>();

    public DbSet<PostingTask> PostingTasks => Set<PostingTask>();

    public DbSet<Application> Applications => Set<Application>();

    public DbSet<Shift> Shifts => Set<Shift>();

    public DbSet<Departure> Departures => Set<Departure>();

    public DbSet<ShiftRecord> ShiftRecords => Set<ShiftRecord>();

    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();

    public DbSet<BriefingScore> BriefingScores => Set<BriefingScore>();

    public DbSet<RoleTemplate> RoleTemplates => Set<RoleTemplate>();

    public DbSet<RoleTemplateTask> RoleTemplateTasks => Set<RoleTemplateTask>();

    public DbSet<PracticeRun> PracticeRuns => Set<PracticeRun>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<UserRole>().HaveConversion<KebabCaseEnumConverter<UserRole>>();
        configurationBuilder.Properties<Avatar>().HaveConversion<KebabCaseEnumConverter<Avatar>>();
        configurationBuilder.Properties<EventKind>().HaveConversion<KebabCaseEnumConverter<EventKind>>();
        configurationBuilder.Properties<Gate>().HaveConversion<KebabCaseEnumConverter<Gate>>();
        configurationBuilder.Properties<ShiftStatus>().HaveConversion<KebabCaseEnumConverter<ShiftStatus>>();
        configurationBuilder.Properties<LateArrival>().HaveConversion<KebabCaseEnumConverter<LateArrival>>();
        configurationBuilder.Properties<LedgerKind>().HaveConversion<KebabCaseEnumConverter<LedgerKind>>();
        configurationBuilder.Properties<LedgerSource>().HaveConversion<KebabCaseEnumConverter<LedgerSource>>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder) =>
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(RooPassportDbContext).Assembly);
}
