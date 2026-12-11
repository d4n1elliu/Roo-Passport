using Microsoft.EntityFrameworkCore;

namespace RooPassport.Infrastructure.Tests;

public sealed class MigrationTests(DatabaseFixture fixture) : IClassFixture<DatabaseFixture>
{
    [Fact]
    public async Task The_migrations_create_everything_the_model_describes()
    {
        await using var scope = fixture.CreateScope();
        var database = scope.Database();

        Assert.False(database.Database.HasPendingModelChanges());
        Assert.Empty(await database.Database.GetPendingMigrationsAsync());
    }

    [Fact]
    public async Task Enums_are_stored_as_the_words_the_api_contract_uses()
    {
        await using var scope = fixture.CreateScope();

        var gates = await scope.Database().Database
            .SqlQuery<string>($"SELECT DISTINCT gate AS \"Value\" FROM posting_tasks")
            .ToListAsync();

        Assert.Equal(["first-timer", "lead-experience", "open"], gates.Order());
    }
}
