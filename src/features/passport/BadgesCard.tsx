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
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className={`rounded-lg border p-3 ${badge.earned ? 'border-accent bg-accent-soft' : 'border-dashed border-line'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold">{badge.name}</h3>
              <Pill tone={badge.earned ? 'success' : 'neutral'}>{badge.earned ? 'Earned' : 'Locked'}</Pill>
            </div>
            <p className="mt-1 text-sm text-muted">{badge.how}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
