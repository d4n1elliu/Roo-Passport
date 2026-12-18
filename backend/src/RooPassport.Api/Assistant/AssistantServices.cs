using System.Net.Http.Headers;
using System.Security.Claims;
using System.Threading.RateLimiting;

using Microsoft.Extensions.AI;

using OllamaSharp;

namespace RooPassport.Api.Assistant;

internal static class AssistantServices
{
    /// <summary>The setting that holds the Ollama API key. Unset on a server with no assistant.</summary>
    public const string ApiKeySetting = "Assistant:ApiKey";

    public const string RateLimitPolicy = "assistant";

    private const string ModelSetting = "Assistant:Model";
    private const string DefaultModel = "gpt-oss:20b";
    private const string HttpClientName = "ollama";
    private static readonly Uri OllamaCloud = new("https://ollama.com");

    // Each question costs money, and the demo accounts are open to anyone, so one person can only ask so many.
    private const int QuestionsPerPerson = 15;
    private static readonly TimeSpan PersonWindow = TimeSpan.FromMinutes(10);

    // A ceiling for the whole server, in case many visitors share the demo accounts at once.
    private const int QuestionsPerDay = 400;

    public static IServiceCollection AddAssistant(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddRateLimiter(options =>
        {
            options.AddPolicy(RateLimitPolicy, context => RateLimitPartition.GetFixedWindowLimiter(
                context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty,
                _ => new FixedWindowRateLimiterOptions { PermitLimit = QuestionsPerPerson, Window = PersonWindow }));
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, bool>(context =>
                context.GetEndpoint()?.Metadata.GetMetadata<AssistantQuestion>() is null
                    ? RateLimitPartition.GetNoLimiter(false)
                    : RateLimitPartition.GetFixedWindowLimiter(
                        true,
                        _ => new FixedWindowRateLimiterOptions { PermitLimit = QuestionsPerDay, Window = TimeSpan.FromDays(1) }));
            options.OnRejected = (rejected, cancellationToken) =>
            {
                rejected.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                return rejected.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>().WriteAsync(new()
                {
                    HttpContext = rejected.HttpContext,
                    ProblemDetails =
                    {
                        Title = "Too many questions",
                        Detail = "The assistant has answered a lot of questions. Try again in a few minutes.",
                        Status = StatusCodes.Status429TooManyRequests,
                    },
                });
            };
        });

        if (configuration[ApiKeySetting] is not { Length: > 0 } apiKey)
        {
            return services;
        }

        var model = configuration[ModelSetting] is { Length: > 0 } chosen ? chosen : DefaultModel;
        services.AddHttpClient(HttpClientName, client =>
        {
            client.BaseAddress = OllamaCloud;
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        });
        return services.AddSingleton<IChatClient>(provider =>
            new OllamaApiClient(provider.GetRequiredService<IHttpClientFactory>().CreateClient(HttpClientName), model));
    }
}

/// <summary>Marks the endpoint that sends a question to the model, for the server-wide limit.</summary>
internal sealed class AssistantQuestion;
