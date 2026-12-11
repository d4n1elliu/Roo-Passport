using System.Net;

namespace RooPassport.Api.Tests;

public sealed class RoleTemplatesTests(DatabaseApiFactory factory) : IClassFixture<DatabaseApiFactory>
{
    [Fact]
    public async Task An_organiser_gets_the_saved_roles_by_name()
    {
        var organiser = await factory.SignInAsync(DatabaseApiFactory.Priya);

        var templates = await JsonAssert.ReadAsync(await organiser.GetAsync("/api/role-templates"));

        Assert.Equal(["Check-in", "Floor"], templates.Strings("name"));
        var checkIn = templates[0];
        Assert.Equal("Front desk, Level 2 foyer", checkIn.Text("meetingPlace"));
        var tasks = checkIn.GetProperty("tasks");
        Assert.Equal(["Check-in lead", "Check-in buddy"], tasks.Strings("title"));
        Assert.Equal(["lead-experience", "first-timer"], tasks.Strings("gate"));
        Assert.All(tasks.EnumerateArray(), task =>
        {
            Assert.Equal(1, task.GetProperty("seats").GetInt32());
            Assert.Equal(3, task.GetProperty("duties").GetArrayLength());
            Assert.False(string.IsNullOrEmpty(task.Text("summary")));
            Assert.False(string.IsNullOrEmpty(task.Text("skill")));
        });
    }

    [Fact]
    public async Task The_saved_roles_are_for_organisers_only()
    {
        var volunteer = await factory.SignInAsync(DatabaseApiFactory.Maya);

        await JsonAssert.ProblemAsync(await volunteer.GetAsync("/api/role-templates"), HttpStatusCode.Forbidden);
    }
}
