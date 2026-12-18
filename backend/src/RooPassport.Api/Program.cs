using System.Text.Json;
using System.Text.Json.Serialization;

using RooPassport.Api.Applications;
using RooPassport.Api.Assistant;
using RooPassport.Api.Auth;
using RooPassport.Api.Demo;
using RooPassport.Api.Events;
using RooPassport.Api.Health;
using RooPassport.Api.Json;
using RooPassport.Api.Postings;
using RooPassport.Api.Selection;
using RooPassport.Api.Shifts;
using RooPassport.Api.Volunteers;
using RooPassport.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "Set the ConnectionStrings:Default setting to the PostgreSQL connection string. See backend/README.md.");
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

builder.Services.AddInfrastructure(connectionString);
builder.Services.AddHealth();
builder.Services.AddAuth();
builder.Services.AddAssistant(builder.Configuration);
// Fixed lists of values travel as the contract's own words, such as "checked-in".
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(
        new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower, allowIntegerValues: false));
    options.SerializerOptions.Converters.Add(new HourMinuteJsonConverter());
});
// A body that cannot be read is the sender's mistake in every environment. Development would otherwise throw,
// which reaches the client as a 500.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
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
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapHealth();

// Everything under /api needs a signed-in user unless it says otherwise, so a new endpoint is never open by mistake.
var api = app.MapGroup("/api").RequireAuthorization();
api.MapAuth();
api.MapEvents();
api.MapPostings();
api.MapWeights();
api.MapRoleTemplates();
api.MapApplications();
api.MapShifts();
api.MapShiftDecisions();
api.MapSelection();
api.MapVolunteers();
api.MapDemo();
api.MapAssistant();

await app.RunAsync();
