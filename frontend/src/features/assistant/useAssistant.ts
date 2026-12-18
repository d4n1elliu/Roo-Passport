import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { askAssistant, getAssistantStatus } from '../../api/assistant';
import { queryKeys } from '../../api/queryKeys';
import type { AssistantMessage } from '../../api/schemas/assistant';

// The server takes this many turns at most, so older ones are left out of what is sent.
const MAX_TURNS = 20;

const FALLBACK_ERROR = 'The assistant could not answer just now. Please try again.';

export const useAssistantAvailable = (): boolean =>
  useQuery({ queryKey: queryKeys.assistant, queryFn: getAssistantStatus, staleTime: Infinity }).data?.available ??
  false;

/** One conversation, kept only while the page is open. */
export function useConversation() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [answering, setAnswering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(question: string) {
    const asked: AssistantMessage[] = [...messages, { role: 'user', text: question }];
    setMessages(asked);
    setAnswering(true);
    setError(null);
    try {
      let answer = '';
      for await (const text of askAssistant(asked.slice(-MAX_TURNS))) {
        answer += text;
        setMessages([...asked, { role: 'assistant', text: answer }]);
      }
    } catch (failure) {
      // A half-written answer is dropped, so the next question is not sent with it as if it were complete.
      setMessages(asked);
      setError(failure instanceof Error ? failure.message : FALLBACK_ERROR);
    } finally {
      setAnswering(false);
    }
  }

  return { messages, answering, error, ask };
}
