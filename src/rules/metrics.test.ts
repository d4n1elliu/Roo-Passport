import { describe, expect, it } from 'vitest';
import { metrics, type History } from './metrics';

const NO_HISTORY: History = { committed: 0, attended: 0, onTime: 0, released: 0, hours: 0, briefings: [] };

describe('metrics', () => {
  it('leaves the rates empty when there is no history to divide by', () => {
    const m = metrics(NO_HISTORY);

    expect(m.showUp).toBeNull();
    expect(m.punctuality).toBeNull();
    expect(m.briefingAverage).toBeNull();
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

  it('averages the share of questions right first try, whatever the length of each quiz', () => {
    const briefings = [
      { score: 3, outOf: 3 },
      { score: 2, outOf: 4 },
    ];

    expect(metrics({ ...NO_HISTORY, briefings }).briefingAverage).toBe(0.75);
  });
});
