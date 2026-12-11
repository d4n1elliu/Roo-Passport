using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using RooPassport.Infrastructure.Seed;

namespace RooPassport.Infrastructure;

public static class InfrastructureServices
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString) =>
        services.AddDbContext<RooPassportDbContext>(options => options.UseRooPassportDatabase(connectionString));

    /// <summary>Applies any migrations the database is missing, then loads the demo data if it holds none.</summary>
    public static async Task MigrateAndSeedDatabaseAsync(
        this IServiceProvider services,
        CancellationToken cancellationToken = default)
    {
        await using var scope = services.CreateAsyncScope();
        var database = scope.ServiceProvider.GetRequiredService<RooPassportDbContext>();
        await database.Database.MigrateAsync(cancellationToken);
        await DemoData.SeedIfEmptyAsync(database, TimeProvider.System.GetUtcNow(), cancellationToken);
    }

    internal static DbContextOptionsBuilder UseRooPassportDatabase(
        this DbContextOptionsBuilder options,
        string connectionString) =>
        options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention();
}
