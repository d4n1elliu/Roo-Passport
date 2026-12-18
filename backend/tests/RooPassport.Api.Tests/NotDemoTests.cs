using System.Net;
using System.Net.Http.Json;

namespace RooPassport.Api.Tests;

public sealed class NotDemoTests(NotDemoApiFactory factory) : IClassFixture<NotDemoApiFactory>
{
    [Fact]
    public async Task A_server_that_is_not_a_demo_has_no_demo_endpoints()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);

        await JsonAssert.ProblemAsync(await maya.DeleteAsync("/api/demo/data"), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await maya.GetAsync("/api/demo/mission"), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(
            await maya.PostAsJsonAsync("/api/demo/mission/stamps", new { onTime = true }),
            HttpStatusCode.NotFound);
        // The data is still there.
        var postings = await JsonAssert.ReadAsync(await maya.GetAsync("/api/postings"));
        Assert.Equal(6, postings.GetArrayLength());
    }

    [Fact]
    public async Task A_server_with_no_assistant_key_says_the_assistant_is_unavailable()
    {
        var maya = await factory.SignInAsync(DatabaseApiFactory.Maya);

        var status = await JsonAssert.ReadAsync(await maya.GetAsync("/api/assistant"));

        Assert.False(status.GetProperty("available").GetBoolean());
        await JsonAssert.ProblemAsync(
            await maya.PostAsJsonAsync("/api/assistant/messages", new { messages = new[] { new { role = "user", text = "Hi" } } }),
            HttpStatusCode.ServiceUnavailable);
    }
}
