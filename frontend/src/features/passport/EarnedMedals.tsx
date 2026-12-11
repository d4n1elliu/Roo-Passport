import { Medal } from './Medal';

/** The badges a volunteer holds, each as a small medal beside its name. Renders nothing when there are none. */
export function EarnedMedals({ badges }: { badges: { id: string; name: string }[] }) {
  if (badges.length === 0) return null;

  return (
    <ul aria-label="Badges earned" className="flex flex-wrap gap-2">
      {badges.map((badge) => (
        <li key={badge.id} className="inline-flex items-center gap-2 border border-line bg-canvas px-2.5 py-1 text-sm">
          <Medal badgeId={badge.id} size="small" />
          <strong className="font-semibold">{badge.name}</strong>
        </li>
      ))}
    </ul>
  );
}
