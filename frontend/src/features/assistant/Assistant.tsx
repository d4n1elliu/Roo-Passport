import { motion } from 'motion/react';
import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { APPEAR, FLAT_SHADOW, PRESS } from '../../components/motion';
import { Button } from '../../components/ui';
import { useAssistantAvailable, useConversation } from './useAssistant';

const QUESTION_MAX = 1000;

const SUGGESTIONS = [
  'Where and when do I meet for my shift?',
  'How many points until my next tier?',
  'Which tasks can I take?',
];

/** A chat with the assistant, opened from a button in the corner of every volunteer page. */
export function Assistant() {
  const available = useAssistantAvailable();
  const [open, setOpen] = useState(false);

  if (!available) return null;
  if (open) {
    return (
      <Chat
        onClose={() => {
          setOpen(false);
        }}
      />
    );
  }

  return (
    <motion.button
      type="button"
      className="fixed right-4 bottom-4 z-20 cursor-pointer border-2 border-ink bg-mint px-4 py-2.5 text-sm font-bold text-ink hover:bg-mint-strong"
      style={{ boxShadow: FLAT_SHADOW }}
      {...PRESS}
      onClick={() => {
        setOpen(true);
      }}
    >
      Ask Roo
    </motion.button>
  );
}

function Chat({ onClose }: { onClose: () => void }) {
  const { messages, answering, error, ask } = useConversation();
  const [question, setQuestion] = useState('');
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    // Keeps the newest words in view as the answer grows.
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, error]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  function send(text: string) {
    const trimmed = text.trim();
    if (trimmed === '' || answering) return;
    setQuestion('');
    void ask(trimmed);
  }

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    send(question);
  }

  const waiting = answering && messages.at(-1)?.role === 'user';

  return (
    <motion.section
      aria-labelledby={titleId}
      className="fixed right-4 bottom-4 z-20 flex max-h-[min(34rem,calc(100dvh-2rem))] w-[min(24rem,calc(100vw-2rem))] flex-col border-2 border-ink bg-white shadow-block"
      {...APPEAR}
    >
      <header className="flex items-center justify-between gap-2 border-b-2 border-ink bg-mint px-4 py-2.5">
        <h2 id={titleId} className="text-base font-bold">
          Ask Roo
        </h2>
        <Button aria-label="Close the assistant" onClick={onClose}>
          Close
        </Button>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-label="Conversation"
        className="grid min-h-40 flex-1 content-start gap-2 overflow-y-auto p-4"
      >
        {messages.length === 0 && (
          <>
            <p className="text-sm text-muted">Ask about your shifts, the events, or your points and badges.</p>
            {SUGGESTIONS.map((suggestion) => (
              <Button
                key={suggestion}
                className="justify-start text-left"
                onClick={() => {
                  send(suggestion);
                }}
              >
                {suggestion}
              </Button>
            ))}
          </>
        )}
        {messages.map((message, index) => (
          <p
            // Messages are only ever added to the end, so a message keeps its place.
            key={index}
            className={
              message.role === 'user'
                ? 'ml-8 justify-self-end border border-ink bg-mint px-3 py-2 text-sm whitespace-pre-wrap'
                : 'mr-8 justify-self-start border border-line bg-canvas px-3 py-2 text-sm whitespace-pre-wrap'
            }
          >
            <span className="sr-only">{message.role === 'user' ? 'You: ' : 'Roo: '}</span>
            {message.text}
          </p>
        ))}
        {waiting && <p className="text-sm text-muted">Roo is looking that up…</p>}
        {error && <p className="border border-danger bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
      </div>

      <form className="grid gap-2 border-t border-line p-3" onSubmit={onSubmit}>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            aria-label="Your question"
            className="min-w-0 flex-1 border border-ink bg-white px-3 py-1.5 text-sm"
            maxLength={QUESTION_MAX}
            placeholder="Type a question"
            value={question}
            onChange={(event) => {
              setQuestion(event.target.value);
            }}
          />
          <Button type="submit" variant="primary" disabled={answering || question.trim() === ''}>
            Send
          </Button>
        </div>
        <p className="text-xs text-muted">
          Answers are written by an AI and can be wrong. Check the page itself before relying on one.
        </p>
      </form>
    </motion.section>
  );
}
