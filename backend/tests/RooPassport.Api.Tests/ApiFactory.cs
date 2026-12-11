using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace RooPassport.Api.Tests;

/// <summary>Runs the API in memory. Its database address has nothing listening, so no test needs PostgreSQL.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string AllowedOrigin = "http://localhost:5173";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseSetting("ConnectionStrings:Default", "Host=127.0.0.1;Port=1;Timeout=1;Username=nobody");
        builder.UseSetting("Cors:AllowedOrigins:0", AllowedOrigin);
    }
}
