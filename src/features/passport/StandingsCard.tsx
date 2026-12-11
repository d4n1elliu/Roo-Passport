import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getStandings } from '../../api/volunteers';
import { Card, Pill } from '../../components/ui';
import { Loadable } from '../../shared/Loadable';

export function StandingsCard({ volunteerId }: { volunteerId: string }) {
  const standings = useQuery({ queryKey: queryKeys.standings, queryFn: getStandings });

  return (
    <Card title="Community standings">
      <Loadable query={standings} loading="Loading the standings…" failure="Could not load the standings.">
        {(rows) =>
          rows.length === 0 ? (
            <p className="text-muted">No volunteers to rank yet.</p>
          ) : (
            <ol className="divide-y divide-line">
              {rows.map((row, i) => {
                const isYou = row.volunteerId === volunteerId;
                return (
                  <li
                    key={row.volunteerId}
                    aria-current={isYou ? 'true' : undefined}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <span className={isYou ? 'font-semibold' : undefined}>
                      <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>
                      {row.name}
                      {isYou && <span className="text-muted"> (you)</span>}
                    </span>
                    <span className="flex items-center gap-2">
                      {row.tier && <Pill tone="accent">{row.tier}</Pill>}
                      <span className="w-14 text-right font-semibold tabular-nums">{row.points} pts</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )
        }
      </Loadable>
    </Card>
  );
}
