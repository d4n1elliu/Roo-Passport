import { useState } from 'react';
import { Button, Card, Columns, Metric, PageHeader, Pill, Toolbar } from '../components/ui';
import { PEOPLE, ROLES } from '../lib/data';
import { encodeSnapshot, profile, snapshot } from '../lib/logic';
import { useStore } from '../lib/store';

export function PassportCard({ name, tier, points }: { name: string; tier: string | null; points: number }) {
  return (
    <section className="credit-card" data-tier={tier?.toLowerCase()} aria-label="Volunteer Credit card">
      <div className="credit-card__row">
        <span className="credit-card__issuer">
          <span className="credit-card__mark" aria-hidden="true">
            ✦
          </span>
          Volunteer Credit
        </span>
        <span className="credit-card__tier">
          <span className="sr-only">Tier: </span>
          {tier ?? 'Getting started'}
        </span>
      </div>
      <div className="credit-card__score">
        <span className="credit-card__label">Passport points</span>
        <strong className="credit-card__points">{points}</strong>
      </div>
      <div className="credit-card__row credit-card__row--bottom">
        <span className="min-w-0">
          <span className="credit-card__label">Volunteer</span>
          <strong className="credit-card__name truncate">{name}</strong>
        </span>
        <span className="credit-card__chip" aria-hidden="true" />
      </div>
    </section>
  );
}

export function Passport() {
  const { state, person } = useStore();
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');
  const p = profile(state, person);
  const who = PEOPLE[person];

  const issued = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const link = `${window.location.origin}${window.location.pathname}#passport=${encodeSnapshot(snapshot(state, person, issued))}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  };

  return (
    <>
      <PageHeader
        title="Passport"
        lead="One portable record of verified shifts, points, badges and skills that travels with you from event to event."
      />
      <div className="grid gap-4">
        <Columns>
          <PassportCard name={who.name} tier={p.tier} points={p.points} />
          <Card title="Share a read-only snapshot">
            <p className="text-sm text-muted">
              The link carries a snapshot of this Passport as it is right now. Anyone with it can view it, and nobody
              can change it.
            </p>
            <label className="mt-3 grid gap-1">
              <span className="text-xs font-medium text-muted">Snapshot link</span>
              <input
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs"
              />
            </label>
            <Toolbar className="mt-3">
              <Button variant="primary" onClick={() => void copy()}>
                Copy link
              </Button>
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-canvas"
              >
                Open snapshot (new tab)
              </a>
              <span role="status" className="text-sm text-muted">
                {copied === 'copied' && 'Link copied.'}
                {copied === 'failed' && 'Could not copy. Select the link and copy it by hand.'}
              </span>
            </Toolbar>
          </Card>
        </Columns>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="Tier" value={p.tier ?? '–'} />
          <Metric label="Points" value={p.points} />
          <Metric label="Verified shifts" value={p.records.length} />
          <Metric label="Hours" value={p.hours} />
        </div>

        <Card title="Event history">
          {p.records.length === 0 ? (
            <p className="text-muted">No verified shifts yet. Your first one will appear here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr className="border-b border-line">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Event
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Role
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Recognition
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-medium">
                      Hours
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...p.records].reverse().map((r, i) => (
                    <tr key={i}>
                      <th scope="row" className="py-2 pr-3 font-medium">
                        {r.eventName}
                        <span className="block text-xs font-normal text-muted">{r.date}</span>
                      </th>
                      <td className="py-2 pr-3">{ROLES[r.role].title}</td>
                      <td className="py-2 pr-3">
                        <span className="flex flex-wrap gap-1">
                          <Pill tone="success">Verified</Pill>
                          {r.onTime && <Pill>On time</Pill>}
                          {r.mentored && <Pill>Helped a newcomer</Pill>}
                          {r.feedback && <Pill>Positive feedback</Pill>}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{r.hours}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">+{r.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Columns>
          <Card title="Skills">
            <ul className="flex flex-wrap gap-2">
              {p.skills.map((s) => (
                <li key={s.name}>
                  <Pill tone={s.verified ? 'success' : 'neutral'}>
                    {s.name} · {s.verified ? 'verified on shift' : 'self-declared'}
                  </Pill>
                </li>
              ))}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Badges earned">
              {p.badges
                .filter((b) => b.earned)
                .map((b) => (
                  <li key={b.id}>
                    <Pill tone="accent">{b.name}</Pill>
                  </li>
                ))}
            </ul>
          </Card>
          <Card title="Briefing game history">
            {p.games.length === 0 ? (
              <p className="text-muted">No briefing games played yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {[...p.games].reverse().map((g, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      {g.eventName} <span className="text-muted">· {ROLES[g.role].title}</span>
                    </span>
                    <Pill tone={g.score === 3 ? 'success' : 'neutral'}>{g.score}/3 first try</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Columns>
      </div>
    </>
  );
}
