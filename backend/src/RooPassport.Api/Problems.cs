namespace RooPassport.Api;

/// <summary>The error responses endpoints share, worded the way the frontend already shows them.</summary>
internal static class Problems
{
    /// <param name="what">The thing that is missing, as it reads after "That", such as "posting".</param>
    public static IResult NotFound(string what) => TypedResults.Problem(
        title: "Not found",
        detail: $"That {what} does not exist.",
        statusCode: StatusCodes.Status404NotFound);

    public static IResult Invalid(string detail) => TypedResults.Problem(
        title: "Invalid request",
        detail: detail,
        statusCode: StatusCodes.Status400BadRequest);
}
