import { describe, expect, it } from 'vitest';
import { compareRank, type Ranked } from './ranking';

const names = (rows: Ranked[]): string[] => rows.toSorted(compareRank).map((row) => row.name);

describe('compareRank', () => {
  it('puts the higher score first', () => {
    const rows = [
      { name: 'Low', total: 40, daysWaiting: 30, prioritised: false },
      { name: 'High', total: 90, daysWaiting: 0, prioritised: false },
    ];

    expect(names(rows)).toEqual(['High', 'Low']);
  });

  it('breaks a tie in favour of whoever has waited longer', () => {
    const rows = [
      { name: 'Recent', total: 70, daysWaiting: 3, prioritised: false },
      { name: 'Patient', total: 70, daysWaiting: 21, prioritised: false },
    ];

    expect(names(rows)).toEqual(['Patient', 'Recent']);
  });

  it('falls back to the name so equal applicants keep a stable order', () => {
    const rows = [
      { name: 'Sam', total: 70, daysWaiting: 10, prioritised: false },
      { name: 'Aria', total: 70, daysWaiting: 10, prioritised: false },
    ];

    expect(names(rows)).toEqual(['Aria', 'Sam']);
  });

  it('puts a prioritised applicant ahead of a higher score', () => {
    const rows = [
      { name: 'Veteran', total: 90, daysWaiting: 30, prioritised: false },
      { name: 'Newcomer', total: 40, daysWaiting: 0, prioritised: true },
    ];

    expect(names(rows)).toEqual(['Newcomer', 'Veteran']);
  });

  it('ranks prioritised applicants among themselves by score', () => {
    const rows = [
      { name: 'Low', total: 40, daysWaiting: 0, prioritised: true },
      { name: 'High', total: 60, daysWaiting: 0, prioritised: true },
    ];

    expect(names(rows)).toEqual(['High', 'Low']);
  });
});
