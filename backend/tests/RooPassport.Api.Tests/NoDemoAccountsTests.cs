using System.Net;

namespace RooPassport.Api.Tests;

public sealed class NoDemoAccountsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task A_server_with_no_demo_password_lists_no_demo_accounts()
    {
        var response = await factory.CreateClient().GetAsync("/api/auth/demo-accounts");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }
}
