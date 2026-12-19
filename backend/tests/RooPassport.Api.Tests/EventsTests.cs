using System.Net;
using System.Text.Json;

namespace RooPassport.Api.Tests;

public sealed class EventsTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    [Fact]
    public async Task The_events_are_listed_by_date_in_the_contracts_shape()
    {
        var client = await factory.SignInAsync(DatabaseApiFactory.Maya);

        var events = await JsonAssert.ReadAsync(await client.GetAsync("/api/events"));

        Assert.Equal(
            [
                "Hacks of Kindness",
                "Build AI × NeurIPS: Koalas After Dark",
                "Beyond Earth · Digital Space Hackathon",
                "AI Engineer Melbourne 2027",
            ],
            events.Strings("name"));
        var koalas = events[1];
        Assert.True(Guid.TryParse(koalas.Text("id"), out _));
        Assert.Equal("meetup", koalas.Text("kind"));
        Assert.Equal("2026-12-10", koalas.Text("startDate"));
        Assert.Equal("2026-12-10", koalas.Text("endDate"));
        Assert.Equal("18:00", koalas.Text("startTime"));
        Assert.Equal("22:00", koalas.Text("endTime"));
        Assert.Equal("WILD LIFE Sydney Zoo, Darling Harbour", koalas.Text("venue"));
        Assert.Equal("https://luma.com/hxduf68y", koalas.Text("listingUrl"));
        Assert.Equal("#191d36", koalas.Text("coverBackground"));
        Assert.Equal(JsonValueKind.Null, events[3].GetProperty("startTime").ValueKind);
        Assert.Equal(JsonValueKind.Null, events[2].GetProperty("coverBackground").ValueKind);
    }

    [Fact]
    public async Task The_events_need_a_signed_in_user()
    {
        var response = await factory.CreateClient().GetAsync("/api/events");

        await JsonAssert.ProblemAsync(response, HttpStatusCode.Unauthorized);
    }
}
