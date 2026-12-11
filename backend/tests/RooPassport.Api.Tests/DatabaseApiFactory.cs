using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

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
    public const string Maya = "maya@example.org";
    public const string Alex = "alex@example.org";
    public const string Priya = "priya@example.org";

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:18").Build();

    public Task InitializeAsync() => _container.StartAsync();

    /// <summary>A client that sends the token of one of the demo accounts with every request.</summary>
    public async Task<HttpClient> SignInAsync(string email)
    {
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
        builder.UseSetting("Demo:Password", DemoPassword);
    }
}
