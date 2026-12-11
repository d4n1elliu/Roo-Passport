using System.Security.Claims;

using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using RooPassport.Domain.Entities;
using RooPassport.Infrastructure;
using RooPassport.Infrastructure.Seed;

namespace RooPassport.Api.Auth;

internal static class AuthEndpoints
{
    /// <summary>The setting that holds the demo accounts' shared password. Unset on a server with no demo accounts.</summary>
    public const string DemoPasswordSetting = "Demo:Password";

    private static readonly TimeSpan SessionLifetime = TimeSpan.FromDays(7);

    public static IServiceCollection AddAuth(this IServiceCollection services)
    {
        services
            .AddAuthentication(SessionAuthenticationHandler.SchemeName)
            .AddScheme<AuthenticationSchemeOptions, SessionAuthenticationHandler>(
                SessionAuthenticationHandler.SchemeName,
                configureOptions: null);
        services
            .AddAuthorizationBuilder()
            .AddPolicy(Policies.Volunteer, policy => policy.RequireRole(nameof(UserRole.Volunteer)))
            .AddPolicy(Policies.Organiser, policy => policy.RequireRole(nameof(UserRole.Organiser)));
        return services.AddSingleton(TimeProvider.System);
    }

    public static void MapAuth(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/auth");
        auth.MapPost("/session", SignInAsync).AllowAnonymous();
        auth.MapGet("/session", GetSessionAsync);
        // Signing out with a token that is no longer good still succeeds: the visitor ends up signed out either way.
        auth.MapDelete("/session", SignOutAsync).AllowAnonymous();
        auth.MapGet("/demo-accounts", ListDemoAccountsAsync).AllowAnonymous();
    }

    private static async Task<IResult> SignInAsync(
        Credentials credentials,
        RooPassportDbContext database,
        IPasswordHasher<User> hasher,
        TimeProvider time,
        CancellationToken cancellationToken)
    {
        // Addresses are stored in lower case, so the one typed is compared the same way.
        var email = credentials.Email?.Trim().ToLowerInvariant();
        var user = await database.Users.SingleOrDefaultAsync(user => user.Email == email, cancellationToken);
        if (user?.PasswordHash is null
            || credentials.Password is null
            || hasher.VerifyHashedPassword(user, user.PasswordHash, credentials.Password)
                == PasswordVerificationResult.Failed)
        {
            return TypedResults.Problem(
                title: "Not signed in",
                detail: "That email and password do not match an account.",
                statusCode: StatusCodes.Status401Unauthorized);
        }

        var now = time.GetUtcNow();
        await database.Sessions
            .Where(session => session.UserId == user.Id && session.ExpiresAt <= now)
            .ExecuteDeleteAsync(cancellationToken);

        var token = SessionTokens.Create();
        database.Sessions.Add(new Session
        {
            UserId = user.Id,
            TokenHash = SessionTokens.Hash(token),
            ExpiresAt = now + SessionLifetime,
        });
        await database.SaveChangesAsync(cancellationToken);

        return TypedResults.Json(
            new SessionResponse(token, UserResponse.From(user)),
            statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> GetSessionAsync(
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var userId = principal.UserId();
        var user = await database.Users.SingleAsync(user => user.Id == userId, cancellationToken);
        return TypedResults.Ok(UserResponse.From(user));
    }

    private static async Task<IResult> SignOutAsync(
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        if (Guid.TryParse(principal.FindFirstValue(SessionAuthenticationHandler.SessionIdClaim), out var sessionId))
        {
            await database.Sessions.Where(session => session.Id == sessionId).ExecuteDeleteAsync(cancellationToken);
        }

        return TypedResults.NoContent();
    }

    private static async Task<IResult> ListDemoAccountsAsync(
        IConfiguration configuration,
        RooPassportDbContext database,
        CancellationToken cancellationToken)
    {
        var password = configuration[DemoPasswordSetting];
        if (string.IsNullOrEmpty(password))
        {
            return TypedResults.Problem(
                title: "Not found",
                detail: "This server has no demo accounts.",
                statusCode: StatusCodes.Status404NotFound);
        }

        var emails = DemoAccounts.All.Select(account => account.Email).ToList();
        var users = await database.Users
            .Where(user => emails.Contains(user.Email))
            .ToDictionaryAsync(user => user.Email, cancellationToken);

        return TypedResults.Ok(DemoAccounts.All
            .Where(account => users.ContainsKey(account.Email))
            .Select(account => new DemoAccountResponse(
                users[account.Email].Name,
                users[account.Email].Role,
                account.Description,
                account.Email,
                password)));
    }
}
