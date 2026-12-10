import { useEffect, useState } from 'react';
import type { Briefing } from '../../api/schemas/briefing';
import { Button, Card, Pill, Toolbar } from '../../components/ui';

const CARD_TYPE = 'text/plain';
const CLOCK_TICK_MS = 500;
const MS_PER_SECOND = 1000;

/** Whole seconds since the run started. Never zero, so a finished run always shows a time. */
const secondsSince = (startedAt: number): number =>
  Math.max(1, Math.round((performance.now() - startedAt) / MS_PER_SECOND));

interface RelayResult {
  seconds: number;
  /** Cards put on a wrong destination along the way. */
  retries: number;
}

/**
 * The drag-and-drop game: rounds of cards, each belonging on one destination. A card can be dragged, or selected
 * and then put down by selecting a destination, so it works with a keyboard and on touch screens. A wrong
 * destination explains why and counts as a retry. The timer is for replaying, and never blocks finishing.
 */
export function SkillsRelay({
  rounds,
  intro,
  links,
  finishing,
  onDone,
}: {
  rounds: Briefing['relay'];
  intro: Briefing['relayIntro'];
  links: Briefing['relayLinks'];
  /** True while the finished briefing is being saved. */
  finishing: boolean;
  onDone: (result: RelayResult) => void;
}) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [retries, setRetries] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const round = rounds[roundIndex];

  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => {
      setSeconds(secondsSince(startedAt));
    }, CLOCK_TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [startedAt]);

  if (startedAt === null) {
    return (
      <Card title="Volunteer Skills Relay" aside={<Pill tone="accent">Drag and drop</Pill>}>
        <p>{intro} Finish accurately, then try to beat your time.</p>
        {links.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {links.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noreferrer" className="font-medium text-accent underline">
                  {link.label} ↗<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-muted">
          The situations are simulated. The timer is for practice and never blocks completion.
        </p>
        <Toolbar className="mt-4">
          <Button
            variant="primary"
            onClick={() => {
              setStartedAt(performance.now());
            }}
          >
            Start skills relay
          </Button>
        </Toolbar>
      </Card>
    );
  }
  if (!round) return null;

  const waiting = round.cards.filter((card) => !placed.includes(card.id));
  const lastRound = roundIndex === rounds.length - 1;

  const place = (cardId: string, destinationId: string) => {
    const card = waiting.find((c) => c.id === cardId);
    if (!card) return;
    if (card.destination !== destinationId) {
      setRetries(retries + 1);
      setFeedback(`${card.feedback} Try again.`);
      return;
    }
    setPlaced([...placed, card.id]);
    setSelected(null);
    setFeedback(`Placed ${card.label}.`);
  };

  const next = () => {
    if (lastRound) {
      onDone({ seconds: secondsSince(startedAt), retries });
      return;
    }
    setRoundIndex(roundIndex + 1);
    setPlaced([]);
    setSelected(null);
    setFeedback('');
  };

  return (
    <Card
      title={round.title}
      aside={
        <Pill tone="accent">
          {seconds}s · {retries} {retries === 1 ? 'retry' : 'retries'}
        </Pill>
      }
    >
      <p className="text-muted">{round.instruction} Drag a card, or select it and then select a destination.</p>

      <ul aria-label="Cards to place" className="mt-4 flex min-h-16 flex-wrap gap-2">
        {waiting.length === 0 && <li className="py-2 text-sm text-muted">Every card is placed.</li>}
        {waiting.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              draggable
              aria-pressed={selected === card.id}
              onDragStart={(e) => {
                e.dataTransfer.setData(CARD_TYPE, card.id);
                setSelected(card.id);
              }}
              onClick={() => {
                setSelected(selected === card.id ? null : card.id);
              }}
              className="grid cursor-grab gap-0.5 rounded-lg border border-line bg-white px-3 py-2 text-left shadow-sm hover:bg-canvas aria-pressed:border-accent aria-pressed:bg-accent-soft"
            >
              <strong className="text-sm">{card.label}</strong>
              <span className="text-xs text-muted">{card.detail}</span>
            </button>
          </li>
        ))}
      </ul>

      <ul aria-label="Destinations" className="mt-3 grid gap-2 sm:grid-cols-3">
        {round.destinations.map((destination) => {
          const here = round.cards.filter((card) => card.destination === destination.id && placed.includes(card.id));
          return (
            <li key={destination.id}>
              <button
                type="button"
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  place(e.dataTransfer.getData(CARD_TYPE), destination.id);
                }}
                onClick={() => {
                  if (selected) place(selected, destination.id);
                  else setFeedback('Select a card first.');
                }}
                className={`grid min-h-20 w-full content-start gap-1 rounded-lg border-2 border-dashed p-3 text-left ${
                  here.length > 0 ? 'border-success bg-success-soft' : 'border-line bg-canvas'
                }`}
              >
                <strong>{destination.label}</strong>
                <span className="text-sm text-muted">
                  {here.length > 0 ? here.map((card) => `✓ ${card.label}`).join(', ') : 'Drop card here'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" className="mt-3 min-h-5 text-sm">
        {feedback}
      </p>

      {waiting.length === 0 && (
        <Toolbar className="mt-2">
          <Button variant="primary" disabled={finishing} onClick={next}>
            {lastRound ? 'Finish skills relay and confirm my shift' : 'Next round'}
          </Button>
        </Toolbar>
      )}
    </Card>
  );
}
