namespace RooPassport.Api.Tests;

/// <summary>The API against a real database but with no demo password set, as a production server would run.</summary>
public sealed class NotDemoApiFactory : DatabaseApiFactory
{
    protected override bool IsDemo => false;
}
