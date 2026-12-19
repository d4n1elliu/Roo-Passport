import { Link, useParams } from 'react-router';
import { Card, PAGE_TITLE, Tag } from '../components/ui';
import { EarnedMedals, PassportArcade, PassportCard, decodeSnapshot } from '../features/passport';
import { LegalLinks } from '../features/legal';
import { PageMeta } from '../shared/PageMeta';

/** Read-only view of a Passport snapshot carried in the link. It never touches saved state. */
export function SharedPassport() {
  const { code = '' } = useParams();
  const snap = decodeSnapshot(code);

  return (
    <main className="mx-auto grid min-h-screen max-w-2xl content-start gap-4 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <PageMeta
          title="Passport snapshot"
          description="A read-only snapshot of a volunteer’s verified shifts, points, badges and skills."
        />
        <h1 className={PAGE_TITLE}>Roo Passport</h1>
        <Tag tone="accent">Read-only snapshot</Tag>
      </header>

      {snap ? (
        <>
          <PassportArcade name={snap.name} avatar={snap.avatar} shiftsDone={snap.shifts.length} />
          <PassportCard name={snap.name} tier={snap.tier} points={snap.points} />
          <p className="text-sm text-muted">
            {snap.shifts.length} verified {snap.shifts.length === 1 ? 'shift' : 'shifts'} · {snap.hours} volunteer hours
            · snapshot taken {snap.issued}. Demo data: the volunteers are fictional.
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
              <div className="grid gap-3">
                <EarnedMedals badges={snap.badges} />
                <ul aria-label="Verified skills" className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {snap.skills.map((s) => (
                    <li key={s}>
                      <Tag tone="success">{s}</Tag>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </>
      ) : (
        <Card title="This link does not work">
          <p className="text-muted">The snapshot link is incomplete or has been altered. Ask for a fresh one.</p>
        </Card>
      )}

      <p>
        <Link className="font-medium text-accent underline" to="/">
          Open the Roo Passport workspace
        </Link>
      </p>
      <LegalLinks />
    </main>
  );
}
