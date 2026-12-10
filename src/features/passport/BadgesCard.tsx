import type { Passport } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';
import { Medal } from './Medal';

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
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] gap-3 pr-1 pb-1">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className="flex flex-col items-start border-2 border-ink bg-canvas p-3 shadow-[3px_3px_0_var(--color-ink)]"
          >
            <div className="medal-display mb-2.5 self-stretch" data-earned={badge.earned}>
              <Medal badgeId={badge.id} />
            </div>
            <h3 className="font-semibold">{badge.name}</h3>
            <p className="mt-1 mb-2.5 text-sm">{badge.how}</p>
            <span className="mt-auto">
              <Pill tone={badge.earned ? 'success' : 'pending'}>
                {badge.earned ? 'Earned' : `Locked · ${badge.progress.count}/${badge.progress.goal}`}
              </Pill>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
