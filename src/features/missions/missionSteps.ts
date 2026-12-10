import type { Candidate, MissionStampResult } from '../../api/schemas/mission';
import type { DrillResult } from './doorsOpenLevels';

type Phase = 'ready' | 'vacant' | 'offered' | 'briefing' | 'confirmed' | 'late' | 'arrived' | 'verified';

interface Cast {
  buddy: Candidate;
  waitlist: Candidate[];
}

export interface MissionState {
  cast: Cast;
  phase: Phase;
  /** Who holds or is offered the place. null once nobody is left to offer it to. */
  buddy: Candidate | null;
  /** Who would be offered the place next. */
  remaining: Candidate[];
  arrivedLate: boolean;
  /** True once the organiser has chosen to keep a late volunteer's place. */
  waiting: boolean;
  rehearsal: DrillResult | null;
  passCode: string | null;
  /** The volunteer's Passport totals, once the shift is verified. */
  credit: MissionStampResult | null;
  /** Fastest rehearsal with no retries, in seconds. Kept when the mission restarts. */
  best: number | null;
  /** What has happened so far, oldest first. */
  history: string[];
}

export type MissionAction =
  | { type: 'reset' | 'cancel' | 'accept' | 'decline' | 'wait' | 'replace' }
  | { type: 'late'; arrivesAt: string }
  | { type: 'finish-rehearsal'; result: DrillResult; passCode: string }
  | { type: 'check-in'; code: string }
  | { type: 'verify'; credit: MissionStampResult };

export const startMission = (cast: Cast, best: number | null = null): MissionState => ({
  cast,
  phase: 'ready',
  buddy: cast.buddy,
  remaining: cast.waitlist,
  arrivedLate: false,
  waiting: false,
  rehearsal: null,
  passCode: null,
  credit: null,
  best,
  history: ['Check-in team confirmed.'],
});

/** A late volunteer rehearses only once the organiser has agreed to wait for them. */
export const needsRehearsal = (state: MissionState): boolean =>
  state.phase === 'briefing' || (state.phase === 'late' && state.waiting && !state.rehearsal);

/** The pass can be scanned once the volunteer holds one and has not been checked in. */
export const readyToScan = (state: MissionState): boolean =>
  state.phase === 'confirmed' || (state.phase === 'late' && state.waiting && state.rehearsal !== null);

/** Both check-in places count as covered only while the buddy's is confirmed. */
export const isCovered = (state: MissionState): boolean =>
  state.phase === 'ready' || state.phase === 'confirmed' || state.phase === 'arrived' || state.phase === 'verified';

const samePass = (a: string, b: string): boolean => a.trim().toUpperCase() === b.trim().toUpperCase();

const log = (state: MissionState, change: Partial<MissionState>, ...entries: string[]): MissionState => ({
  ...state,
  ...change,
  history: [...state.history, ...entries],
});

function offerNext(state: MissionState, reason: string): MissionState {
  const [next, ...remaining] = state.remaining;
  return log(
    state,
    {
      phase: next ? 'offered' : 'vacant',
      buddy: next ?? null,
      remaining,
      arrivedLate: false,
      waiting: false,
      rehearsal: null,
      passCode: null,
    },
    reason,
    next
      ? `Offer sent to ${next.name}, the next eligible volunteer.`
      : 'No eligible volunteers remain. The shift is still open.',
  );
}

/** One step of the scripted scenario. An action that does not fit the current phase changes nothing. */
export function missionReducer(state: MissionState, action: MissionAction): MissionState {
  if (action.type === 'reset') return startMission(state.cast, state.best);
  const { buddy, phase } = state;
  if (!buddy) return state;

  switch (action.type) {
    case 'cancel':
      return phase === 'ready' ? offerNext(state, `${buddy.name} cancelled the check-in shift.`) : state;
    case 'accept':
      return phase === 'offered'
        ? log(state, { phase: 'briefing' }, `${buddy.name} accepted. Briefing check still pending.`)
        : state;
    case 'decline':
      return phase === 'offered' ? offerNext(state, `${buddy.name} declined the offer.`) : state;
    case 'late':
      return phase === 'offered'
        ? log(
            state,
            { phase: 'late', arrivedLate: true },
            `${buddy.name} can arrive at ${action.arrivesAt}. The opening coverage gap remains.`,
          )
        : state;
    case 'wait':
      return phase === 'late' && !state.waiting
        ? log(state, { waiting: true }, 'The organiser chose to wait. Check-in still has one uncovered place.')
        : state;
    case 'replace':
      return phase === 'late' ? offerNext(state, 'The organiser moved to the next eligible volunteer.') : state;
    case 'finish-rehearsal': {
      if (!needsRehearsal(state)) return state;
      const { result, passCode } = action;
      const best = result.retries === 0 ? Math.min(state.best ?? Infinity, result.seconds) : state.best;
      const passed = { rehearsal: result, passCode, best };
      return phase === 'briefing'
        ? log(
            state,
            { ...passed, phase: 'confirmed' },
            `${buddy.name} passed the Doors Open rehearsal. Check-in is fully covered.`,
          )
        : log(state, passed, `${buddy.name} passed the Doors Open rehearsal. Waiting for arrival.`);
    }
    case 'check-in':
      return readyToScan(state) && state.passCode !== null && samePass(action.code, state.passCode)
        ? log(state, { phase: 'arrived' }, `${buddy.name} checked in using the event pass.`)
        : state;
    case 'verify':
      return phase === 'arrived'
        ? log(
            state,
            { phase: 'verified', credit: action.credit },
            'The organiser verified the shift and awarded Passport points.',
          )
        : state;
  }
}
