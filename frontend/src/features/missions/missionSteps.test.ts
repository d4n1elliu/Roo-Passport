import { describe, expect, it } from 'vitest';
import {
  isCovered,
  missionReducer,
  needsRehearsal,
  readyToScan,
  startMission,
  type MissionAction,
} from './missionSteps';

const cast = {
  buddy: { volunteerId: 'sam', name: 'Sam Nguyen' },
  waitlist: [
    { volunteerId: 'maya', name: 'Maya Patel' },
    { volunteerId: 'ellie', name: 'Ellie Martin' },
  ],
};
const cleanRun = { seconds: 40, retries: 0 };
const play = (...actions: MissionAction[]) => actions.reduce(missionReducer, startMission(cast));

describe('the mission scenario', () => {
  it('offers a cancelled place to the next volunteer and leaves check-in uncovered', () => {
    const state = play({ type: 'cancel' });

    expect(state.phase).toBe('offered');
    expect(state.buddy?.name).toBe('Maya Patel');
    expect(isCovered(state)).toBe(false);
    expect(state.history.at(-1)).toBe('Offer sent to Maya Patel, the next eligible volunteer.');
  });

  it('confirms the place once the rehearsal is passed, then checks in only with the matching pass', () => {
    const confirmed = play(
      { type: 'cancel' },
      { type: 'accept' },
      { type: 'finish-rehearsal', result: cleanRun, passCode: 'VP-ABCD1234' },
    );
    expect(confirmed.phase).toBe('confirmed');
    expect(confirmed.best).toBe(40);
    expect(isCovered(confirmed)).toBe(true);

    expect(missionReducer(confirmed, { type: 'check-in', code: 'VP-WRONG' })).toBe(confirmed);
    expect(missionReducer(confirmed, { type: 'check-in', code: ' vp-abcd1234 ' }).phase).toBe('arrived');
  });

  it('lets a late volunteer rehearse only after the organiser agrees to wait', () => {
    const late = play({ type: 'cancel' }, { type: 'late', arrivesAt: '9:10 am' });
    expect(needsRehearsal(late)).toBe(false);

    const waiting = missionReducer(late, { type: 'wait' });
    expect(needsRehearsal(waiting)).toBe(true);
    expect(readyToScan(waiting)).toBe(false);

    const rehearsed = missionReducer(waiting, { type: 'finish-rehearsal', result: cleanRun, passCode: 'VP-1' });
    expect(rehearsed.phase).toBe('late');
    expect(rehearsed.arrivedLate).toBe(true);
    expect(readyToScan(rehearsed)).toBe(true);
  });

  it('runs out of volunteers when everyone declines', () => {
    const state = play({ type: 'cancel' }, { type: 'decline' }, { type: 'decline' });

    expect(state.phase).toBe('vacant');
    expect(state.buddy).toBeNull();
    expect(state.history.at(-1)).toBe('No eligible volunteers remain. The shift is still open.');
  });

  it('keeps the best clean run when the mission restarts, and ignores a run with retries', () => {
    const slowerWithRetry = { seconds: 20, retries: 1 };
    const first = play(
      { type: 'cancel' },
      { type: 'accept' },
      { type: 'finish-rehearsal', result: cleanRun, passCode: 'VP-1' },
    );
    const again = [{ type: 'reset' }, { type: 'cancel' }, { type: 'accept' }] satisfies MissionAction[];
    const second = missionReducer(again.reduce(missionReducer, first), {
      type: 'finish-rehearsal',
      result: slowerWithRetry,
      passCode: 'VP-2',
    });

    expect(second.best).toBe(40);
  });

  it('ignores an action that does not fit the current step', () => {
    const start = startMission(cast);

    expect(missionReducer(start, { type: 'accept' })).toBe(start);
    expect(missionReducer(start, { type: 'verify', credit: { points: 30, tier: 'Bronze' } })).toBe(start);
  });
});
