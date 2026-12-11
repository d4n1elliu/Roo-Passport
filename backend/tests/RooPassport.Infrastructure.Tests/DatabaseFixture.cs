using Microsoft.Extensions.DependencyInjection;

using Testcontainers.PostgreSql;

namespace RooPassport.Infrastructure.Tests;

/// <summary>
/// A throwaway PostgreSQL in Docker, migrated and seeded the way the API does it on startup. The image matches
/// docker-compose.yml.
/// </summary>
public sealed class DatabaseFixture : IAsyncLifetime
{
    public const string DemoPassword = "a-password-for-tests";

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:18").Build();

    private ServiceProvider? _services;

    public async Task InitializeAsync()
    {
        await _container.StartAsync();
        _services = new ServiceCollection().AddInfrastructure(_container.GetConnectionString()).BuildServiceProvider();
        await MigrateAndSeedAsync();
    }

    public async Task DisposeAsync()
    {
        if (_services is not null)
        {
            await _services.DisposeAsync();
        }

        await _container.DisposeAsync();
    }

    public Task MigrateAndSeedAsync() => Services.MigrateAndSeedDatabaseAsync(DemoPassword);

    public AsyncServiceScope CreateScope() => Services.CreateAsyncScope();

    private ServiceProvider Services =>
        _services ?? throw new InvalidOperationException("The database has not been started.");
}
