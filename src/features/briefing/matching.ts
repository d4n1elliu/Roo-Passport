import type { BriefingGame } from '../../api/schemas/briefing';

/** Which card sits on which question, by id. A question with no card is absent. */
export type Placements = Partial<Record<string, string>>;

/** Puts a card on a question. The card leaves wherever it was, and a card already there goes back to the tray. */
export function place(placements: Placements, slotId: string, cardId: string): Placements {
  const elsewhere = Object.entries(placements).filter(([slot, card]) => slot !== slotId && card !== cardId);
  return { ...Object.fromEntries(elsewhere), [slotId]: cardId };
}

/** Takes the card off a question, back to the tray. */
export function clear(placements: Placements, slotId: string): Placements {
  return Object.fromEntries(Object.entries(placements).filter(([slot]) => slot !== slotId));
}

/** The ids of the questions holding the wrong card. Empty questions are not counted: they are not answered yet. */
export function wrongSlots(game: BriefingGame, placements: Placements): string[] {
  return game.slots
    .filter((slot) => placements[slot.id] !== undefined && placements[slot.id] !== slot.answer)
    .map((slot) => slot.id);
}

export const isComplete = (game: BriefingGame, placements: Placements): boolean =>
  game.slots.every((slot) => placements[slot.id] !== undefined);
