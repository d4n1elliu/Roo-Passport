using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure.Seed;

namespace RooPassport.Infrastructure;

public static class InfrastructureServices
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString) =>
        services
            .AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>()
            .AddDbContext<RooPassportDbContext>(options => options.UseRooPassportDatabase(connectionString));

    /// <summary>
    /// Applies any migrations the database is missing, then loads the demo data if it holds none.
    /// </summary>
    /// <param name="demoPassword">The demo accounts' shared password. Null leaves them unable to sign in.</param>
    public static async Task MigrateAndSeedDatabaseAsync(
        this IServiceProvider services,
        string? demoPassword,
        CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var database = scope.ServiceProvider.GetRequiredService<RooPassportDbContext>();
        await database.Database.MigrateAsync(cancellationToken);
        await DemoData.SeedIfEmptyAsync(database, TimeProvider.System.GetUtcNow(), cancellationToken);
        if (demoPassword is not null)
        {
            var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();
            await DemoAccounts.SetPasswordAsync(database, hasher, demoPassword, cancellationToken);
        }
    }

    internal static DbContextOptionsBuilder UseRooPassportDatabase(
        this DbContextOptionsBuilder options,
        string connectionString) =>
        options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention();
}
