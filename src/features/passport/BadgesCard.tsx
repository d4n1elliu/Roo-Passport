import type { Passport } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';

export function BadgesCard({ badges }: Pick<Passport, 'badges'>) {
  return (
    <Card
      title="Badges"
      aside={
        <Pill>
          {badges.filter((badge) => badge.earned).length} of {badges.length} earned
        </Pill>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {badges.map((badge) => (
          <li key={badge.id} className="flex flex-col items-start gap-2 rounded-lg border border-line bg-canvas p-3">
            <span
              aria-hidden="true"
              className={`grid size-10 place-items-center rounded-full border-2 text-lg ${
                badge.earned
                  ? 'border-ink bg-medal text-ink shadow-[2px_2px_0_var(--color-ink)]'
                  : 'border-line bg-white text-muted'
              }`}
            >
              {badge.icon}
            </span>
            <h3 className="font-semibold">{badge.name}</h3>
            <p className="text-sm text-muted">{badge.how}</p>
            <span className="mt-auto">
              <Pill tone={badge.earned ? 'success' : 'neutral'}>
                {badge.earned ? 'Earned' : `${badge.progress.count} of ${badge.progress.goal}`}
              </Pill>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
