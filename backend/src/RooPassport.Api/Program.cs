using System.Text.Json;
using System.Text.Json.Serialization;

using RooPassport.Api.Auth;
using RooPassport.Api.Health;
using RooPassport.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "Set the ConnectionStrings:Default setting to the PostgreSQL connection string. See backend/README.md.");
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddHealth();
builder.Services.AddAuth();
// Fixed lists of values travel as the contract's own words, such as "checked-in".
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower)));
// Every error leaves as an RFC 9457 problem details body, which is what the frontend's client reads.
builder.Services.AddProblemDetails();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    await app.Services.MigrateAndSeedDatabaseAsync(app.Configuration[AuthEndpoints.DemoPasswordSetting]);
}

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapHealth();

// Everything under /api needs a signed-in user unless it says otherwise, so a new endpoint is never open by mistake.
app.MapGroup("/api").RequireAuthorization().MapAuth();

await app.RunAsync();
