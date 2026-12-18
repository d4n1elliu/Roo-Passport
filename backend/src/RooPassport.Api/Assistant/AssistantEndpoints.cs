using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using System.Security.Claims;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;

using RooPassport.Api.Auth;
using RooPassport.Api.Shifts;
using RooPassport.Infrastructure;

namespace RooPassport.Api.Assistant;

/// <summary>
/// A chat assistant that answers a volunteer's questions from their own record. A server with no API key
/// reports it as unavailable, and the frontend then hides it.
/// </summary>
internal static partial class AssistantEndpoints
{
    private const int MaxTurns = 20;
    private const int MaxQuestionLength = 1000;

    // An earlier answer comes back with the next question. This is longer than any answer of MaxAnswerTokens.
    private const int MaxAnswerLength = 6000;
    private const int MaxAnswerTokens = 600;

    // Enough for the model to call each tool and then answer, and no more if it keeps asking.
    private const int MaxToolRounds = 4;

    private const string TextEvent = "text";
    private const string ErrorEvent = "error";

    public static void MapAssistant(this IEndpointRouteBuilder app)
    {
        var assistant = app.MapGroup("/assistant").RequireAuthorization(Policies.Volunteer);
        assistant.MapGet("/", (IServiceProvider services) =>
            TypedResults.Ok(new AssistantStatusResponse(services.GetService<IChatClient>() is not null)));
        assistant.MapPost("/messages", AnswerAsync)
            .WithMetadata(new AssistantQuestion())
            .RequireRateLimiting(AssistantServices.RateLimitPolicy);
    }

    private static async Task<IResult> AnswerAsync(
        AssistantRequest request,
        ClaimsPrincipal principal,
        RooPassportDbContext database,
        IServiceProvider services,
        TimeProvider time,
        ILoggerFactory loggers,
        CancellationToken cancellationToken)
    {
        if (services.GetService<IChatClient>() is not { } model)
        {
            return TypedResults.Problem(
                title: "Not available",
                detail: "The assistant is not set up on this server.",
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }

        if (Conversation(request) is not { } conversation)
        {
            return Problems.Invalid("Send a question of up to 1,000 characters.");
        }

        var userId = principal.UserId();
        var name = await database.Users.Where(user => user.Id == userId).Select(user => user.Name).SingleAsync(cancellationToken);
        var today = DateOnly.FromDateTime(MeetingTime.VenueNow(time.GetUtcNow()));
        var options = new ChatOptions
        {
            Tools = new AssistantTools(database, userId, cancellationToken).All,
            MaxOutputTokens = MaxAnswerTokens,
        };
        var answer = new FunctionInvokingChatClient(model) { MaximumIterationsPerRequest = MaxToolRounds }
            .GetStreamingResponseAsync(
                [new ChatMessage(ChatRole.System, AssistantPrompt.For(name, today)), .. conversation],
                options,
                cancellationToken);

        return TypedResults.ServerSentEvents(
            StreamAsync(answer, loggers.CreateLogger(typeof(AssistantEndpoints)), cancellationToken));
    }

    /// <summary>The conversation as the model takes it, or null when the request is not a valid one.</summary>
    private static List<ChatMessage>? Conversation(AssistantRequest request)
    {
        if (request.Messages is not { Count: > 0 and <= MaxTurns } turns
            || turns[^1].Role != AssistantRole.User
            || turns.Any(turn => turn.Role is not { } role
                || turn.Text?.Trim() is not { Length: > 0 } text
                || text.Length > (role == AssistantRole.User ? MaxQuestionLength : MaxAnswerLength)))
        {
            return null;
        }

        return
        [
            .. turns.Select(turn => new ChatMessage(
                turn.Role == AssistantRole.User ? ChatRole.User : ChatRole.Assistant,
                turn.Text?.Trim())),
        ];
    }

    /// <summary>
    /// Passes the answer on as it is written. The response has already started by the time the model can fail,
    /// so a failure is sent as a last event for the frontend to show, not as an error status.
    /// </summary>
    private static async IAsyncEnumerable<SseItem<AssistantChunk>> StreamAsync(
        IAsyncEnumerable<ChatResponseUpdate> answer,
        ILogger logger,
        [EnumeratorCancellation] CancellationToken cancellationToken)
    {
        await using var updates = answer.GetAsyncEnumerator(cancellationToken);
        while (true)
        {
            string? text;
            try
            {
                if (!await updates.MoveNextAsync())
                {
                    yield break;
                }

                text = updates.Current.Text;
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                AnswerFailed(logger, exception);
                text = null;
            }

            if (text is null)
            {
                yield return new(new("The assistant could not answer just now. Please try again."), ErrorEvent);
                yield break;
            }

            if (text.Length > 0)
            {
                yield return new(new(text), TextEvent);
            }
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "The assistant's model could not finish an answer.")]
    private static partial void AnswerFailed(ILogger logger, Exception exception);
}
