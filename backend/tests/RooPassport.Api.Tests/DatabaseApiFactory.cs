using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;

using Testcontainers.PostgreSql;

namespace RooPassport.Api.Tests;

/// <summary>
/// Runs the API in memory against a throwaway PostgreSQL in Docker, which the API migrates and seeds as it starts.
/// The image matches docker-compose.yml.
/// </summary>
public class DatabaseApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string DemoPassword = "a-password-for-tests";
    public const string Maya = "maya@example.org";
    public const string Alex = "alex@example.org";
    public const string Sam = "sam@example.org";
    public const string Ellie = "ellie@example.org";
    public const string Jordan = "jordan@example.org";
    public const string Aria = "aria@example.org";
    public const string Priya = "priya@example.org";

    /// <summary>False for a server with no demo password, as a production one would be.</summary>
    protected virtual bool IsDemo => true;

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:18").Build();

    public Task InitializeAsync() => _container.StartAsync();

    /// <summary>Runs work against the API's own database, for what a test cannot set up or see through the API.</summary>
    public async Task<T> DatabaseAsync<T>(Func<RooPassportDbContext, Task<T>> work)
    {
        // Creating a client starts the API, which migrates and seeds the database.
        using var started = CreateClient();
        await using var scope = Services.CreateAsyncScope();
        return await work(scope.ServiceProvider.GetRequiredService<RooPassportDbContext>());
    }

    /// <summary>
    /// A client that sends the token of one of the demo's people with every request. Those without a demo account
    /// are given the same password first.
    /// </summary>
    public async Task<HttpClient> SignInAsync(string email)
    {
        await DatabaseAsync(async database =>
        {
            var user = await database.Users.SingleAsync(user => user.Email == email);
            user.PasswordHash ??= new PasswordHasher<User>().HashPassword(user, DemoPassword);
            return await database.SaveChangesAsync();
        });
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/session", new { email, password = DemoPassword });
        var session = await response.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer",
            session.GetProperty("token").GetString());
        return client;
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        await base.DisposeAsync();
        await _container.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Not Development: that environment reads the developer's own user secrets, which name their real database.
        builder.UseEnvironment("Production");
        builder.UseSetting("ConnectionStrings:Default", _container.GetConnectionString());
        builder.UseSetting("Database:MigrateOnStartup", "true");
        if (IsDemo)
        {
            builder.UseSetting("Demo:Password", DemoPassword);
        }
    }
}
