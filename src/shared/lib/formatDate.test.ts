import { describe, expect, it } from 'vitest';
import { formatDateRange, formatTime } from './formatDate';

describe('formatDateRange', () => {
  it('writes a single day in full, Australian style', () => {
    expect(formatDateRange('2026-12-05', '2026-12-05')).toBe('Saturday 5 December 2026');
  });

  it('joins days in the same month', () => {
    expect(formatDateRange('2026-12-07', '2026-12-08')).toBe('7–8 December 2026');
  });

  it('spells out both ends when a range crosses into another year', () => {
    expect(formatDateRange('2026-12-30', '2027-01-02')).toMatch(/^30 December 2026\s–\s2 January 2027$/u);
  });
});

describe('formatTime', () => {
  it('uses a 12-hour clock', () => {
    expect(formatTime('18:00')).toMatch(/^6:00\spm$/u);
    expect(formatTime('08:30')).toMatch(/^8:30\sam$/u);
  });
});
