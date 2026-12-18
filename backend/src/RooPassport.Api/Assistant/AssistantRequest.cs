namespace RooPassport.Api.Assistant;

/// <summary>The conversation so far, oldest first, ending with the volunteer's new question.</summary>
internal sealed record AssistantRequest(IReadOnlyList<AssistantTurn>? Messages);

/// <summary>One thing said in the conversation. Either field may be missing from a malformed request.</summary>
internal sealed record AssistantTurn(AssistantRole? Role, string? Text);

internal enum AssistantRole
{
    User,
    Assistant,
}

internal sealed record AssistantStatusResponse(bool Available);

/// <summary>The next few words of the answer, or the message to show when the answer could not be finished.</summary>
internal sealed record AssistantChunk(string Text);
