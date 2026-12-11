using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace RooPassport.Infrastructure;

/// <summary>
/// Lets the <c>dotnet ef</c> tool build the model without starting the API. Writing a migration never connects,
/// so the fallback address only has to be well formed; applying one reads the real address from the environment.
/// </summary>
internal sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<RooPassportDbContext>
{
    public RooPassportDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Database=roo_passport";
        var options = new DbContextOptionsBuilder<RooPassportDbContext>();
        options.UseRooPassportDatabase(connectionString);
        return new RooPassportDbContext(options.Options);
    }
}
