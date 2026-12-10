import type { Passport } from '../../api/schemas/passport';
import { Card, Pill } from '../../components/ui';
import { EarnedMedals } from './EarnedMedals';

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
      <div className="mt-4">
        <EarnedMedals badges={badges.filter((badge) => badge.earned)} />
      </div>
    </Card>
  );
}
