import type { LedgerEntry, LedgerSource } from '../api/schemas/passport';
import { LEDGER_POINTS, balanceOf, runningBalances, type LedgerKind } from '../rules/ledger';
import type { PersonId } from './fixtures/people';
import type { MockPosting, MockState } from './state';

const MS_PER_HOUR = 3_600_000;

const REASON: Record<LedgerKind, string> = {
  completion: 'Completed a verified shift',
  'on-time': 'Arrived on time',
  mentored: 'Helped a newcomer',
  feedback: 'Positive feedback from the organiser',
  'late-release': 'Released a confirmed spot less than 48 hours before the event',
  'late-unflagged': 'Arrived late without flagging it',
  'late-replaced': 'Could only arrive late, and the place went to someone else',
  'no-show': 'Did not turn up for a confirmed shift',
};

export const ledgerKindsOf = (state: MockState, person: PersonId): LedgerKind[] =>
  state.ledger.filter((entry) => entry.person === person).map((entry) => entry.kind);

/** A volunteer's points: their ledger's balance. */
export const pointsOf = (state: MockState, person: PersonId): number => balanceOf(ledgerKindsOf(state, person));

/** Adds entries for one volunteer at one event, in the order given. */
export function addToLedger(
  state: MockState,
  person: PersonId,
  event: { eventName: string; date: string | null },
  kinds: LedgerKind[],
  source: LedgerSource,
): void {
  for (const kind of kinds) {
    state.ledger.push({ person, eventName: event.eventName, date: event.date, kind, source });
  }
}

/** Hours from now until the volunteers meet, or null when the event has no published date. */
export function hoursBeforeMeeting(posting: MockPosting): number | null {
  if (posting.date === null) return null;
  return (new Date(`${posting.date}T${posting.meetTime}`).getTime() - Date.now()) / MS_PER_HOUR;
}

export function toLedger(state: MockState, person: PersonId): LedgerEntry[] {
  const mine = state.ledger.filter((entry) => entry.person === person);
  const balances = runningBalances(mine.map((entry) => entry.kind));
  return mine.map(({ eventName, date, kind, source }, i) => ({
    eventName,
    date,
    points: LEDGER_POINTS[kind],
    balance: balances[i] ?? 0,
    reason: REASON[kind],
    source,
  }));
}

/** Names of events where a no-show was recorded, oldest first. */
export const noShowEventsOf = (state: MockState, person: PersonId): string[] =>
  state.ledger.filter((entry) => entry.person === person && entry.kind === 'no-show').map((e) => e.eventName);
