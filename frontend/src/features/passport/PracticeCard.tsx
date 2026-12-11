import type { ReactNode } from 'react';
import type { Passport } from '../../api/schemas/passport';
import { Card, Toolbar } from '../../components/ui';

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export function PracticeCard({ practice, links }: { practice: Passport['practice']; links: ReactNode }) {
  return (
    <Card title="Briefing game">
      {practice.latest ? (
        <p>
          <strong>{count(practice.runs, 'practice run', 'practice runs')} completed</strong> · Latest:{' '}
          {practice.latest.seconds}s · {count(practice.latest.retries, 'retry', 'retries')}
        </p>
      ) : (
        <p className="text-muted">Practise the Hacks of Kindness opening before your shift.</p>
      )}
      <Toolbar className="mt-3">{links}</Toolbar>
    </Card>
  );
}
