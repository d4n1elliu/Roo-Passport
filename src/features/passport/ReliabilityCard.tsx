import type { Passport } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';
import { RELIABILITY_TIERS, type ReliabilityTier } from '../../rules/reliability';

export const RELIABILITY_LABEL: Record<ReliabilityTier, string> = {
  new: 'New',
  building: 'Building a record',
  consistent: 'Consistent',
};

const HOW: Record<ReliabilityTier, string> = {
  new: 'Your first verified attendance is still ahead.',
  building: 'You have started recording attendance.',
  consistent: 'At least three recorded attendance outcomes, with on-time arrivals for at least two out of every three.',
};

export function ReliabilityCard({ passport }: { passport: Pick<Passport, 'reliability' | 'noShowEvents'> }) {
  const { reliability, noShowEvents } = passport;

  return (
    <Card
      title="Reliability tier"
      aside={<Pill tone={reliability === 'consistent' ? 'success' : 'neutral'}>{RELIABILITY_LABEL[reliability]}</Pill>}
    >
      <p>{HOW[reliability]}</p>
      <details className="mt-3">
        <summary className="cursor-pointer font-medium">How tiers work</summary>
        <dl className="mt-2 grid gap-1.5 text-sm">
          {RELIABILITY_TIERS.map((tier) => (
            <div key={tier}>
              <dt className="inline font-semibold">{RELIABILITY_LABEL[tier]}</dt>
              <dd className="inline"> · {HOW[tier]}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-muted">
          Confirmed no-shows count towards reliability. Spots released before attendance is recorded, and offers that
          were never accepted, do not.
        </p>
      </details>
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
