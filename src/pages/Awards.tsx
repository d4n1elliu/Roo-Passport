import { Card, Columns, Metric, PageHeader, Pill } from '../components/ui';
import { PEOPLE, POINTS, TIERS } from '../lib/data';
import { profile, standings } from '../lib/logic';
import { useStore } from '../lib/store';
import { useVolunteerId } from '../lib/useVolunteerId';

export function Awards() {
  const { state } = useStore();
  const person = useVolunteerId();
  const p = profile(state, person);
  const top = Math.max(...TIERS.map((t) => t.at));
  const progress = Math.min(100, Math.round((p.points / top) * 100));

  return (
    <>
      <PageHeader
        title="Awards"
        lead={`${PEOPLE[person].name}'s recognition across every event. Points only come from shifts an organiser has verified.`}
      />
      <div className="grid gap-4">
        <Card title="Tier" aside={<Pill tone={p.tier ? 'accent' : 'neutral'}>{p.tier ?? 'Getting started'}</Pill>}>
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Points" value={p.points} />
            <Metric label="Verified shifts" value={p.records.length} />
            <Metric label="Hours" value={p.hours} />
          </div>
          <div
            role="progressbar"
            aria-label="Progress to Gold"
            aria-valuemin={0}
            aria-valuemax={top}
            aria-valuenow={Math.min(p.points, top)}
            aria-valuetext={`${p.points} of ${top} points`}
            className="mt-4 h-2 overflow-hidden rounded-full bg-accent-soft"
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
          </div>
          <ul className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted">
            {TIERS.map((t) => (
              <li key={t.name} className={p.points >= t.at ? 'font-semibold text-accent' : undefined}>
                {t.name} · {t.at}
                {p.points >= t.at && <span className="sr-only"> (reached)</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            {p.next
              ? `${p.next.at - p.points} more points to reach ${p.next.name}.`
              : 'Top tier reached. Thank you for showing up.'}
          </p>
        </Card>

        <Card
          title="Badges"
          aside={
            <Pill>
              {p.badges.filter((b) => b.earned).length} of {p.badges.length} earned
            </Pill>
          }
        >
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {p.badges.map((b) => (
              <li
                key={b.id}
                className={`rounded-lg border p-3 ${b.earned ? 'border-accent bg-accent-soft' : 'border-dashed border-line'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{b.name}</h3>
                  <Pill tone={b.earned ? 'success' : 'neutral'}>{b.earned ? 'Earned' : 'Locked'}</Pill>
                </div>
                <p className="mt-1 text-sm text-muted">{b.how}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Columns>
          <Card title="How points work">
            <ul className="divide-y divide-line">
              {(
                [
                  ['Completing a verified shift', POINTS.completion],
                  ['Arriving on time', POINTS.onTime],
                  ['Helping a newcomer', POINTS.mentored],
                  ['Positive feedback', POINTS.feedback],
                ] as const
              ).map(([label, points]) => (
                <li key={label} className="flex justify-between gap-2 py-2">
                  <span>{label}</span>
                  <span className="font-semibold tabular-nums">+{points}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Community standings">
            <ol className="divide-y divide-line">
              {standings(state).map((s, i) => (
                <li
                  key={s.person}
                  aria-current={s.person === person ? 'true' : undefined}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <span className={s.person === person ? 'font-semibold' : undefined}>
                    <span className="mr-2 text-muted tabular-nums">{i + 1}.</span>
                    {PEOPLE[s.person].name}
                    {s.person === person && <span className="text-muted"> (you)</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {s.tier && <Pill tone="accent">{s.tier}</Pill>}
                    <span className="w-14 text-right font-semibold tabular-nums">{s.points} pts</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </Columns>
      </div>
    </>
  );
}
