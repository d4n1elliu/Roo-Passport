using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

using Testcontainers.PostgreSql;

namespace RooPassport.Api.Tests;

/// <summary>
/// Runs the API in memory against a throwaway PostgreSQL in Docker, which the API migrates and seeds as it starts.
/// The image matches docker-compose.yml.
/// </summary>
public sealed class DatabaseApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string DemoPassword = "a-password-for-tests";

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:18").Build();

    public Task InitializeAsync() => _container.StartAsync();

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        await _container.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseSetting("ConnectionStrings:Default", _container.GetConnectionString());
        builder.UseSetting("Database:MigrateOnStartup", "true");
        builder.UseSetting("Demo:Password", DemoPassword);
    }
}
