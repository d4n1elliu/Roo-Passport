import { useState, type DragEvent } from 'react';
import type { BriefingGame as Game } from '../../api/schemas/briefing';
import { Button, Card, Pill, Toolbar } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { clear, isComplete, place, wrongSlots, type Placements } from './matching';

const CARD_TYPE = 'text/plain';
const CARD_CLASS =
  'cursor-grab rounded-lg border border-line bg-white px-3 py-2 text-left text-sm font-medium shadow-sm hover:bg-canvas aria-pressed:border-accent aria-pressed:bg-accent-soft';

const allowDrop = (e: DragEvent) => {
  e.preventDefault();
};

/**
 * The matching game: each card goes on the question it answers. Cards can be dragged, or picked with a click or
 * the keyboard and then dropped on a question the same way, so it works without a mouse.
 */
export function BriefingGame({
  taskTitle,
  game,
  finishing,
  onDone,
}: {
  taskTitle: string;
  game: Game;
  /** True while the finished briefing is being saved. */
  finishing: boolean;
  onDone: () => void;
}) {
  const [placements, setPlacements] = useState<Placements>({});
  const [picked, setPicked] = useState<string | null>(null);
  /** The questions found wrong at the last check. null until the answers have been checked. */
  const [wrong, setWrong] = useState<string[] | null>(null);

  const text = (cardId: string | undefined): string => {
    const card = game.cards.find((c) => c.id === cardId);
    if (!card) return '';
    return card.isTime ? formatTime(card.value) : card.value;
  };
  const placed = new Set(Object.values(placements));
  const tray = game.cards.filter((card) => !placed.has(card.id));
  const solved = wrong?.length === 0;

  const change = (next: Placements) => {
    setPlacements(next);
    setPicked(null);
    setWrong(null);
  };
  const dropOn = (slotId: string, cardId: string) => {
    if (game.cards.some((card) => card.id === cardId)) change(place(placements, slotId, cardId));
  };

  return (
    <Card title={`${taskTitle} shift details`} aside={<Pill tone="accent">Matching game</Pill>}>
      <p className="text-muted">
        Drag each card onto the question it answers. You can also select a card, then select a question. Select a filled
        question to take its card back. Not every card has a home.
      </p>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {game.slots.map((slot) => {
          const cardId = placements[slot.id];
          const isWrong = wrong?.includes(slot.id) ?? false;
          return (
            <li key={slot.id}>
              <button
                type="button"
                disabled={solved}
                draggable={cardId !== undefined}
                onDragStart={(e) => {
                  if (cardId) e.dataTransfer.setData(CARD_TYPE, cardId);
                }}
                onDragOver={allowDrop}
                onDrop={(e) => {
                  e.preventDefault();
                  dropOn(slot.id, e.dataTransfer.getData(CARD_TYPE));
                }}
                onClick={() => {
                  if (picked) dropOn(slot.id, picked);
                  else if (cardId) change(clear(placements, slot.id));
                }}
                className={`grid min-h-20 w-full content-start gap-1 rounded-lg border-2 border-dashed p-3 text-left ${
                  isWrong ? 'border-danger bg-danger-soft' : 'border-line bg-canvas'
                }`}
              >
                <span className="text-sm text-muted">{slot.prompt}</span>
                <span className="font-semibold">{cardId ? text(cardId) : 'Empty'}</span>
                {isWrong && <span className="text-xs text-danger">Not this one. Try another card.</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <h3 className="mt-5 mb-2 text-sm font-semibold">Cards</h3>
      <ul aria-label="Cards to place" className="flex min-h-12 flex-wrap gap-2 rounded-lg border border-line p-2">
        {tray.length === 0 && <li className="px-1 py-2 text-sm text-muted">Every card is placed.</li>}
        {tray.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              draggable
              aria-pressed={picked === card.id}
              onDragStart={(e) => {
                e.dataTransfer.setData(CARD_TYPE, card.id);
              }}
              onClick={() => {
                setPicked(picked === card.id ? null : card.id);
              }}
              className={CARD_CLASS}
            >
              {text(card.id)}
            </button>
          </li>
        ))}
      </ul>

      <div role="status" className="mt-4">
        {picked && <p className="text-sm text-muted">{text(picked)} selected. Now select the question it answers.</p>}
        {wrong && wrong.length > 0 && (
          <p className="rounded-lg bg-pending-soft px-3 py-2 text-sm text-pending">
            {game.slots.length - wrong.length} of {game.slots.length} right. Change the ones marked and check again.
          </p>
        )}
        {solved && (
          <p className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
            <strong>All matched.</strong> You know when to arrive and where to go.
          </p>
        )}
      </div>

      <Toolbar className="mt-3">
        {solved ? (
          <Button variant="primary" disabled={finishing} onClick={onDone}>
            Finish and confirm my shift
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={!isComplete(game, placements)}
            onClick={() => {
              setWrong(wrongSlots(game, placements));
            }}
          >
            Check my answers
          </Button>
        )}
      </Toolbar>
    </Card>
  );
}
