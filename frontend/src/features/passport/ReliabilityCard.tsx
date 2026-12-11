import type { Passport } from '../../api/schemas/passport';
import { Card } from '../../components/ui';
import { RELIABILITY_TIERS, type ReliabilityTier } from '../../rules/reliability';

export const RELIABILITY_LABEL: Record<ReliabilityTier, string> = {
  new: 'New',
  building: 'Building a record',
  consistent: 'Consistent',
};

const MEANING: Record<ReliabilityTier, string> = {
  new: 'No attendance recorded yet.',
  building: 'Attendance recorded. Three shifts, mostly on time, reach Consistent.',
  consistent: 'On time for at least two of every three recorded shifts.',
};

export function ReliabilityCard({ passport }: { passport: Pick<Passport, 'reliability' | 'noShowEvents'> }) {
  const { reliability, noShowEvents } = passport;
  const reached = RELIABILITY_TIERS.indexOf(reliability);

  return (
    <Card title="Reliability tier">
      <ol className="grid grid-cols-3 gap-2">
        {RELIABILITY_TIERS.map((tier, step) => (
          <li key={tier} aria-current={tier === reliability ? 'step' : undefined} className="grid gap-1.5">
            <span
              aria-hidden="true"
              className={`h-2 rounded-full ${step <= reached ? 'bg-accent' : 'bg-accent-soft'}`}
            />
            <span className={`text-xs ${tier === reliability ? 'font-semibold text-accent' : 'text-muted'}`}>
              {RELIABILITY_LABEL[tier]}
              {tier === reliability && <span className="sr-only"> (your tier)</span>}
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-sm text-muted">
        {MEANING[reliability]} Based on verified shifts and recorded no-shows. Releasing a spot early does not count.
      </p>

      {noShowEvents.length > 0 && (
        <>
          <h3 className="mt-4 font-semibold">Recorded no-shows</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {noShowEvents.map((eventName) => (
              <li key={eventName}>{eventName}</li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
