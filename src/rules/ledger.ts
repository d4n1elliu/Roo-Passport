import { POINTS, type Recognition } from './points';

export const LEDGER_KINDS = [
  'completion',
  'on-time',
  'mentored',
  'feedback',
  'late-release',
  'late-unflagged',
  'late-replaced',
  'no-show',
] as const;
export type LedgerKind = (typeof LEDGER_KINDS)[number];

/** What each demerit takes off. Declining an offer, or releasing a spot with enough notice, costs nothing. */
export const DEMERITS = { lateRelease: 5, lateUnflagged: 5, lateReplaced: 5, noShow: 20 } as const;

/** A confirmed spot released with less notice than this before the volunteers meet is a late release. */
export const LATE_RELEASE_HOURS = 48;

/** Merits are positive and demerits negative. */
export const LEDGER_POINTS: Record<LedgerKind, number> = {
  completion: POINTS.completion,
  'on-time': POINTS.onTime,
  mentored: POINTS.mentored,
  feedback: POINTS.feedback,
  'late-release': -DEMERITS.lateRelease,
  'late-unflagged': -DEMERITS.lateUnflagged,
  'late-replaced': -DEMERITS.lateReplaced,
  'no-show': -DEMERITS.noShow,
};

/** The merit entries one verified shift earns. Their points add up to pointsFor the same shift. */
export const meritsFor = ({ onTime, mentored, feedback }: Recognition): LedgerKind[] => [
  'completion',
  ...(onTime ? (['on-time'] satisfies LedgerKind[]) : []),
  ...(mentored ? (['mentored'] satisfies LedgerKind[]) : []),
  ...(feedback ? (['feedback'] satisfies LedgerKind[]) : []),
];

/**
 * Whether releasing a confirmed spot this long before the volunteers meet is a late release. An event with no
 * published date cannot be late for, so null is never late.
 */
export const isLateRelease = (hoursBeforeMeeting: number | null): boolean =>
  hoursBeforeMeeting !== null && hoursBeforeMeeting < LATE_RELEASE_HOURS;

/**
 * The balance after each entry, oldest first. A balance never goes below zero, so a demerit can only take what is
 * there and points earned afterwards count in full.
 */
export function runningBalances(kinds: LedgerKind[]): number[] {
  let balance = 0;
  return kinds.map((kind) => {
    balance = Math.max(0, balance + LEDGER_POINTS[kind]);
    return balance;
  });
}

export const balanceOf = (kinds: LedgerKind[]): number => runningBalances(kinds).at(-1) ?? 0;
