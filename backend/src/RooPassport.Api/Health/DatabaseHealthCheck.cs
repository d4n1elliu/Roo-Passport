using Microsoft.Extensions.Diagnostics.HealthChecks;

using RooPassport.Infrastructure;

namespace RooPassport.Api.Health;

/// <summary>Healthy when PostgreSQL accepts a connection.</summary>
internal sealed class DatabaseHealthCheck(RooPassportDbContext database) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default) =>
        await database.Database.CanConnectAsync(cancellationToken)
            ? HealthCheckResult.Healthy()
            : HealthCheckResult.Unhealthy("The database cannot be reached.");
}
