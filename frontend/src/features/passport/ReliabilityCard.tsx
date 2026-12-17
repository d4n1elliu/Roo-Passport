import { motion } from 'motion/react';
import type { Passport } from '../../api/schemas/passport';
import { FILL } from '../../components/motion';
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

// Each step starts filling as the one before it is part way, so the bar reads left to right.
const STEP_DELAY_SECONDS = 0.2;

export function ReliabilityCard({ passport }: { passport: Pick<Passport, 'reliability' | 'noShowEvents'> }) {
  const { reliability, noShowEvents } = passport;
  const reached = RELIABILITY_TIERS.indexOf(reliability);

  return (
    <Card title="Reliability tier">
      <ol className="grid grid-cols-3 gap-2">
        {RELIABILITY_TIERS.map((tier, step) => (
          <li key={tier} aria-current={tier === reliability ? 'step' : undefined} className="grid gap-1.5">
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-accent-soft">
              {step <= reached && (
                <motion.span
                  className="block h-full origin-left bg-accent"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ ...FILL, delay: step * STEP_DELAY_SECONDS }}
                />
              )}
            </span>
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
