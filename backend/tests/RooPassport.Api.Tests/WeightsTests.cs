using System.Net;
using System.Net.Http.Json;

namespace RooPassport.Api.Tests;

public sealed class WeightsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    private static readonly string[] Criteria = ["reliability", "experience", "fit", "availability", "briefing", "fairness"];

    private static object Weights(int reliability = 10, int fairness = 50) =>
        new { reliability, experience = 0, fit = 25, availability = 15, briefing = 5, fairness };

    private static async Task<string> PathFor(HttpClient client, string eventName)
    {
        var postings = await JsonAssert.ReadAsync(await client.GetAsync("/api/postings"));
        var id = postings.EnumerateArray().Single(posting => posting.Text("eventName") == eventName).Text("id");
        return $"/api/postings/{id}/weights";
    }

    [Fact]
    public async Task A_posting_starts_with_the_default_weights()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);

        var weights = await JsonAssert.ReadAsync(await organiser.GetAsync(await PathFor(organiser, "City2Surf")));

        Assert.Equal([30, 20, 20, 15, 5, 10], Criteria.Select(criterion => weights.GetProperty(criterion).GetInt32()));
    }

    [Fact]
    public async Task An_organiser_replaces_the_weights_of_one_posting()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var path = await PathFor(organiser, "Vivid Sydney");

        var replaced = await JsonAssert.ReadAsync(await organiser.PutAsJsonAsync(path, Weights()));

        Assert.Equal([10, 0, 25, 15, 5, 50], Criteria.Select(criterion => replaced.GetProperty(criterion).GetInt32()));
        var stored = await JsonAssert.ReadAsync(await organiser.GetAsync(path));
        Assert.Equal([10, 0, 25, 15, 5, 50], Criteria.Select(criterion => stored.GetProperty(criterion).GetInt32()));
        var other = await JsonAssert.ReadAsync(await organiser.GetAsync(await PathFor(organiser, "Sydney Festival")));
        Assert.Equal(30, other.GetProperty("reliability").GetInt32());
    }

    [Fact]
    public async Task A_weight_outside_0_to_50_is_refused()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        var path = await PathFor(organiser, "AI Skills Workshop");

        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(path, Weights(reliability: 51)), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(path, Weights(fairness: -1)), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(path, new { reliability = 10 }), HttpStatusCode.BadRequest);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(path, new { reliability = 1.5 }), HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task The_weights_are_for_organisers_only()
    {
        var volunteer = await factory.SignInAsync(DatabaseApiFactory.Maya);
        var path = await PathFor(volunteer, "City2Surf");

        await JsonAssert.ProblemAsync(await volunteer.GetAsync(path), HttpStatusCode.Forbidden);
        await JsonAssert.ProblemAsync(await volunteer.PutAsJsonAsync(path, Weights()), HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task The_weights_of_an_unknown_posting_are_not_found()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);
        const string path = "/api/postings/0197a5d2-0000-7000-8000-000000000000/weights";

        await JsonAssert.ProblemAsync(await organiser.GetAsync(path), HttpStatusCode.NotFound);
        await JsonAssert.ProblemAsync(await organiser.PutAsJsonAsync(path, Weights()), HttpStatusCode.NotFound);
    }
}
