import type { Passport } from '../../api/schemas/passport';
import { Card, Metric, Pill } from '../../components/ui';

const FULL = 100;

export function TierCard({ passport }: { passport: Passport }) {
  const { points, tier, nextTier, tiers } = passport;
  const top = tiers.at(-1);

  return (
    <Card title="Tier" aside={<Pill tone={tier ? 'accent' : 'neutral'}>{tier ?? 'Getting started'}</Pill>}>
      <div className="grid grid-cols-3 gap-3">
        <Metric label="Points" value={points} />
        <Metric label="Verified shifts" value={passport.records.length} />
        <Metric label="Hours" value={passport.hours} />
      </div>
      {top && (
        <div
          role="progressbar"
          aria-label={`Progress to ${top.name}`}
          aria-valuemin={0}
          aria-valuemax={top.at}
          aria-valuenow={Math.min(points, top.at)}
          aria-valuetext={`${points} of ${top.at} points`}
          className="mt-4 h-2 overflow-hidden rounded-full bg-accent-soft"
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${Math.min(FULL, Math.round((points / top.at) * FULL))}%` }}
          />
        </div>
      )}
      <ul className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted">
        {tiers.map((t) => (
          <li key={t.name} className={points >= t.at ? 'font-semibold text-accent' : undefined}>
            {t.name} · {t.at}
            {points >= t.at && <span className="sr-only"> (reached)</span>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        {nextTier
          ? `${nextTier.at - points} more points to reach ${nextTier.name}.`
          : 'Top tier reached. Thank you for showing up.'}
      </p>
    </Card>
  );
}
