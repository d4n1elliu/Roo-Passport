using Microsoft.Extensions.DependencyInjection;

namespace RooPassport.Infrastructure.Tests;

internal static class ScopeExtensions
{
    public static RooPassportDbContext Database(this AsyncServiceScope scope) =>
        scope.ServiceProvider.GetRequiredService<RooPassportDbContext>();
}
