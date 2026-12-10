import { describe, expect, it } from 'vitest';
import { metrics, type History } from './metrics';

const NO_HISTORY: History = { committed: 0, attended: 0, onTime: 0, released: 0, hours: 0, briefingScores: [] };

describe('metrics', () => {
  it('leaves the rates empty when there is no history to divide by', () => {
    const m = metrics(NO_HISTORY);

    expect(m.showUp).toBeNull();
    expect(m.punctuality).toBeNull();
    expect(m.gameAvg).toBeNull();
    expect(m.noShows).toBe(0);
  });

  it('counts a commitment that was neither attended nor released as a no-show', () => {
    const m = metrics({ ...NO_HISTORY, committed: 5, attended: 2, onTime: 1, released: 1 });

    expect(m.noShows).toBe(2);
    expect(m.showUp).toBe(0.4);
    expect(m.punctuality).toBe(0.5);
  });

  it('never reports negative no-shows', () => {
    expect(metrics({ ...NO_HISTORY, committed: 1, attended: 1, released: 1 }).noShows).toBe(0);
  });

  it('counts each attended shift as an event done', () => {
    expect(metrics({ ...NO_HISTORY, committed: 4, attended: 3 }).events).toBe(3);
  });

  it('averages first-try briefing scores', () => {
    expect(metrics({ ...NO_HISTORY, briefingScores: [3, 2] }).gameAvg).toBe(2.5);
  });
});
