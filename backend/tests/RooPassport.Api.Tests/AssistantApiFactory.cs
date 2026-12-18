using System.Runtime.CompilerServices;

using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.DependencyInjection;

namespace RooPassport.Api.Tests;

/// <summary>The API with a stand-in for the assistant's model, so no test calls a paid service.</summary>
public sealed class AssistantApiFactory : DatabaseApiFactory
{
    /// <summary>A question that makes the stand-in model fail part-way through its answer.</summary>
    public const string FailingQuestion = "fail";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureTestServices(services => services.AddSingleton<IChatClient, ScriptedModel>());
    }

    /// <summary>
    /// Treats the question as the name of a tool, calls it, and answers with exactly what the tool returned, so a
    /// test can read what the real model would have been given.
    /// </summary>
    private sealed class ScriptedModel : IChatClient
    {
        public async IAsyncEnumerable<ChatResponseUpdate> GetStreamingResponseAsync(
            IEnumerable<ChatMessage> messages,
            ChatOptions? options = null,
            [EnumeratorCancellation] CancellationToken cancellationToken = default)
        {
            await Task.Yield();
            var conversation = messages.ToList();
            var question = conversation.Last(message => message.Role == ChatRole.User).Text;
            yield return new ChatResponseUpdate(ChatRole.Assistant, "Looking. ");
            if (question == FailingQuestion)
            {
                throw new InvalidOperationException("The model is down.");
            }

            var results = conversation.SelectMany(message => message.Contents).OfType<FunctionResultContent>().ToList();
            yield return results.Count == 0
                ? new ChatResponseUpdate(ChatRole.Assistant, [new FunctionCallContent("call-1", question)])
                : new ChatResponseUpdate(ChatRole.Assistant, string.Concat(results.Select(result => result.Result)));
        }

        public Task<ChatResponse> GetResponseAsync(
            IEnumerable<ChatMessage> messages,
            ChatOptions? options = null,
            CancellationToken cancellationToken = default) => throw new NotSupportedException();

        public object? GetService(Type serviceType, object? serviceKey = null) => null;

        public void Dispose()
        {
        }
    }
}
