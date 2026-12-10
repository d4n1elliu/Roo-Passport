import type { Passport } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';

export function SkillsCard({ skills, badges }: Pick<Passport, 'skills' | 'badges'>) {
  return (
    <Card title="Skills">
      <ul className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <li key={skill.name}>
            <Pill tone={skill.verified ? 'success' : 'neutral'}>
              {skill.name} · {skill.verified ? 'verified on shift' : 'self-declared'}
            </Pill>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Badges earned">
        {badges
          .filter((badge) => badge.earned)
          .map((badge) => (
            <li key={badge.id}>
              <Pill tone="accent">{badge.name}</Pill>
            </li>
          ))}
      </ul>
    </Card>
  );
}
