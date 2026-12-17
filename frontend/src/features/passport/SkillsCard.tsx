import type { Passport } from '../../api/schemas/passport';
import { Card, Tag } from '../../components/ui';
import { EarnedMedals } from './EarnedMedals';

export function SkillsCard({ skills, badges }: Pick<Passport, 'skills' | 'badges'>) {
  return (
    <Card title="Skills">
      {skills.length === 0 ? (
        <p className="text-muted">No skills recorded yet. They are added from the tasks you take on.</p>
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
          {skills.map((skill) => (
            <li key={skill.name}>
              <Tag tone={skill.verified ? 'success' : 'neutral'}>
                {skill.name} · {skill.verified ? 'verified on shift' : 'self-declared'}
              </Tag>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <EarnedMedals badges={badges.filter((badge) => badge.earned)} />
      </div>
    </Card>
  );
}
