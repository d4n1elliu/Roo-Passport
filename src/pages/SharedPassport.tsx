import { Card, Pill } from '../components/ui';
import { decodeSnapshot } from '../lib/logic';
import { PassportCard } from './Passport';

/** Read-only view of a Passport snapshot carried in the link. It never touches saved state. */
export function SharedPassport({ code }: { code: string }) {
  const snap = decodeSnapshot(code);
  const home = window.location.pathname;

  return (
    <main className="mx-auto grid min-h-screen max-w-2xl content-start gap-4 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Volunteer Passport</h1>
        <Pill tone="accent">Read-only snapshot</Pill>
      </header>

      {snap ? (
        <>
          <PassportCard
            name={snap.name}
            memberNo={snap.memberNo}
            tier={snap.tier}
            points={snap.points}
            shifts={snap.shifts.length}
            hours={snap.hours}
          />
          <p className="text-sm text-muted">
            Snapshot taken {snap.issued}. Demo data: the volunteers are fictional.
          </p>

          <Card title="Verified shifts">
            {snap.shifts.length === 0 ? (
              <p className="text-muted">No verified shifts yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {snap.shifts.map((s, i) => (
                  <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      <span className="font-medium">{s.event}</span>
                      <span className="block text-xs text-muted">
                        {s.role} · {s.date}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">+{s.points}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Badges and verified skills">
            {snap.badges.length + snap.skills.length === 0 ? (
              <p className="text-muted">None yet.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {snap.badges.map((b) => (
                  <li key={`badge:${b}`}>
                    <Pill tone="accent">{b}</Pill>
                  </li>
                ))}
                {snap.skills.map((s) => (
                  <li key={`skill:${s}`}>
                    <Pill tone="success">{s}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : (
        <Card title="This link does not work">
          <p className="text-muted">The snapshot link is incomplete or has been altered. Ask for a fresh one.</p>
        </Card>
      )}

      <p>
        <a className="font-medium text-accent underline" href={home}>
          Open the Volunteer Passport workspace
        </a>
      </p>
    </main>
  );
}
