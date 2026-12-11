namespace RooPassport.Api.Tests;

public sealed class CorsTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private const string AllowOriginHeader = "Access-Control-Allow-Origin";

    private readonly HttpClient _client = factory.CreateClient();

    private async Task<HttpResponseMessage> GetFrom(string origin)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health/live");
        request.Headers.Add("Origin", origin);
        return await _client.SendAsync(request);
    }

    [Fact]
    public async Task The_configured_frontend_origin_is_allowed()
    {
        var response = await GetFrom(ApiFactory.AllowedOrigin);

        Assert.Equal(ApiFactory.AllowedOrigin, Assert.Single(response.Headers.GetValues(AllowOriginHeader)));
    }

    [Fact]
    public async Task Any_other_origin_is_not()
    {
        var response = await GetFrom("https://elsewhere.example");

        Assert.False(response.Headers.Contains(AllowOriginHeader));
    }
}
