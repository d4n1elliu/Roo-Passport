using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

using RooPassport.Infrastructure;

namespace RooPassport.Api.Tests;

public sealed class AuthTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private const string Maya = "maya@example.org";
    private const string Priya = "priya@example.org";

    private readonly HttpClient _client = factory.CreateClient();

    private Task<HttpResponseMessage> SignIn(string email, string password = DatabaseApiFactory.DemoPassword) =>
        _client.PostAsJsonAsync("/api/auth/session", new { email, password });

    private async Task<string> TokenFor(string email)
    {
        var session = await (await SignIn(email)).Content.ReadFromJsonAsync<JsonElement>();
        return session.GetProperty("token").GetString() ?? throw new InvalidOperationException("No token was returned.");
    }

    private async Task<HttpResponseMessage> Send(HttpMethod method, string? token)
    {
        using var request = new HttpRequestMessage(method, "/api/auth/session");
        if (token is not null)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }

        return await _client.SendAsync(request);
    }

    private static async Task<JsonElement> AssertProblem(HttpResponseMessage response, HttpStatusCode status)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal((int)status, problem.GetProperty("status").GetInt32());
        Assert.False(string.IsNullOrEmpty(problem.GetProperty("title").GetString()));
        return problem;
    }

    [Fact]
    public async Task Signing_in_returns_a_token_and_the_user()
    {
        var response = await SignIn(Maya);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var session = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrEmpty(session.GetProperty("token").GetString()));
        var user = session.GetProperty("user");
        Assert.True(Guid.TryParse(user.GetProperty("id").GetString(), out _));
        Assert.Equal("Maya Patel", user.GetProperty("name").GetString());
        Assert.Equal("volunteer", user.GetProperty("role").GetString());
    }

    [Fact]
    public async Task An_organiser_signs_in_with_the_organiser_role()
    {
        var session = await (await SignIn(Priya)).Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal("organiser", session.GetProperty("user").GetProperty("role").GetString());
    }

    [Fact]
    public async Task The_email_address_is_matched_whatever_its_case()
    {
        var response = await SignIn("  Maya@Example.ORG ");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Theory]
    [InlineData(Maya, "not-the-password")]
    [InlineData("nobody@example.org", DatabaseApiFactory.DemoPassword)]
    [InlineData("sam@example.org", DatabaseApiFactory.DemoPassword)]
    [InlineData(Maya, "")]
    public async Task Signing_in_is_refused_when_the_email_and_password_do_not_match_an_account(
        string email,
        string password)
    {
        var response = await SignIn(email, password);

        var problem = await AssertProblem(response, HttpStatusCode.Unauthorized);
        Assert.Equal("That email and password do not match an account.", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Signing_in_with_nothing_filled_in_is_refused()
    {
        var response = await _client.PostAsJsonAsync("/api/auth/session", new { });

        await AssertProblem(response, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task A_token_restores_the_session()
    {
        var response = await Send(HttpMethod.Get, await TokenFor(Priya));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var user = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Priya Nair", user.GetProperty("name").GetString());
        Assert.Equal("organiser", user.GetProperty("role").GetString());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("not-a-real-token")]
    public async Task A_missing_or_unknown_token_is_not_signed_in(string? token)
    {
        var response = await Send(HttpMethod.Get, token);

        await AssertProblem(response, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task An_expired_token_is_not_signed_in()
    {
        var token = await TokenFor(Maya);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var database = scope.ServiceProvider.GetRequiredService<RooPassportDbContext>();
            await database.Sessions.ExecuteUpdateAsync(sessions =>
                sessions.SetProperty(session => session.ExpiresAt, DateTimeOffset.UtcNow.AddMinutes(-1)));
        }

        var response = await Send(HttpMethod.Get, token);

        await AssertProblem(response, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Signing_out_ends_that_session_and_no_other()
    {
        var first = await TokenFor(Maya);
        var second = await TokenFor(Maya);

        var signedOut = await Send(HttpMethod.Delete, first);

        Assert.Equal(HttpStatusCode.NoContent, signedOut.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Send(HttpMethod.Get, first)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Send(HttpMethod.Get, second)).StatusCode);
    }

    [Fact]
    public async Task Signing_out_without_a_token_still_succeeds()
    {
        var response = await Send(HttpMethod.Delete, token: null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task The_demo_accounts_are_listed_with_the_password_to_sign_in_with()
    {
        var accounts = await _client.GetFromJsonAsync<JsonElement[]>("/api/auth/demo-accounts") ?? [];

        Assert.Equal(["Maya Patel", "Alex Chen", "Priya Nair"], accounts.Select(a => a.GetProperty("name").GetString()));
        Assert.Equal(["volunteer", "volunteer", "organiser"], accounts.Select(a => a.GetProperty("role").GetString()));
        Assert.All(accounts, account =>
        {
            Assert.Equal(DatabaseApiFactory.DemoPassword, account.GetProperty("password").GetString());
            Assert.False(string.IsNullOrEmpty(account.GetProperty("description").GetString()));
        });
        Assert.Equal(Maya, accounts[0].GetProperty("email").GetString());
    }

    [Fact]
    public async Task Neither_passwords_nor_tokens_are_stored_as_they_are()
    {
        var token = await TokenFor(Maya);
        await using var scope = factory.Services.CreateAsyncScope();
        var database = scope.ServiceProvider.GetRequiredService<RooPassportDbContext>();

        var passwordHashes = await database.Users.Select(user => user.PasswordHash).ToListAsync();
        var tokenHashes = await database.Sessions.Select(session => session.TokenHash).ToListAsync();

        Assert.Equal(3, passwordHashes.Count(hash => hash is not null));
        Assert.DoesNotContain(DatabaseApiFactory.DemoPassword, passwordHashes);
        Assert.DoesNotContain(token, tokenHashes);
    }
}
