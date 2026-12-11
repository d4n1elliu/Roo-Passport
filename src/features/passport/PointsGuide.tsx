import { Card } from '../../components/ui';
import { DEMERITS, LATE_RELEASE_HOURS } from '../../rules/ledger';
import { POINTS } from '../../rules/points';

const EARNED = [
  ['Completing a verified shift', POINTS.completion],
  ['Arriving on time', POINTS.onTime],
  ['Helping a newcomer', POINTS.mentored],
  ['Positive feedback', POINTS.feedback],
] as const;

const DEDUCTED = [
  [`Releasing a confirmed spot less than ${LATE_RELEASE_HOURS} hours before the event`, DEMERITS.lateRelease],
  ['Arriving late without flagging it', DEMERITS.lateUnflagged],
  ['Only able to arrive late, and the place went to someone else', DEMERITS.lateReplaced],
  ['Not turning up for a confirmed shift', DEMERITS.noShow],
] as const;

export function PointsGuide() {
  return (
    <Card title="How points work">
      <h3 className="text-sm font-semibold">Earned</h3>
      <ul className="divide-y divide-line">
        {EARNED.map(([label, points]) => (
          <li key={label} className="flex justify-between gap-3 py-2">
            <span>{label}</span>
            <span className="font-semibold tabular-nums">+{points}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-sm font-semibold">Deducted</h3>
      <ul className="divide-y divide-line">
        {DEDUCTED.map(([label, points]) => (
          <li key={label} className="flex justify-between gap-3 py-2">
            <span>{label}</span>
            <span className="font-semibold text-danger tabular-nums">−{points}</span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-sm text-muted">
        Declining an offer, releasing a spot with {LATE_RELEASE_HOURS} hours or more of notice, and flagging that you
        are running late cost nothing. Your points never go below zero. They are separate from MLAI&apos;s Roo points.
      </p>
    </Card>
  );
}
