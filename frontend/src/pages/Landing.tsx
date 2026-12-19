import { PATHS } from '../app/paths';
import { Brand } from '../components/Brand';
import { ButtonLink, Card, Stack, Tag } from '../components/ui';
import { LegalLinks } from '../features/legal';
import { PageMeta } from '../shared/PageMeta';

const REPOSITORY_URL = 'https://github.com/d4n1elliu/Roo-Passport';

const FEATURES = [
  { title: 'Fair shifts', text: 'Places are offered from a scored leaderboard that shows why.' },
  { title: 'Clear briefings', text: 'A short quiz and a game confirm each shift.' },
  { title: 'Lasting recognition', text: 'One Passport of shifts, points and badges for every event.' },
];

const STEPS = [
  { who: 'Volunteer', text: 'Picks a task' },
  { who: 'Organiser', text: 'Sends offers' },
  { who: 'Volunteer', text: 'Does the briefing' },
  { who: 'Organiser', text: 'Checks them in' },
  { who: 'Volunteer', text: 'Earns points' },
];

/** The first page a visitor sees: what the project is, before they are asked to sign in. */
export function Landing() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10">
      <PageMeta
        title="Fair volunteering for community events"
        description="Roo Passport: fair shift allocation, briefings and portable recognition for community events."
      />
      <Stack>
        <header className="grid justify-items-center gap-5 py-6 text-center">
          <Brand stacked />
          <h1 className="max-w-2xl text-2xl leading-tight font-bold tracking-[-0.033em] sm:text-3xl">
            Fair shifts, clear briefings and recognition that volunteers keep.
          </h1>
          <p className="text-base text-muted">A hackathon demo with fictional people. No account needed.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink variant="primary" to={PATHS.signIn}>
              Try the demo
            </ButtonLink>
            <ButtonLink to={REPOSITORY_URL}>View code</ButtonLink>
          </div>
        </header>

        <section aria-labelledby="what-it-does" className="grid gap-4">
          <h2 id="what-it-does" className="sr-only">
            What it does
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map(({ title, text }) => (
              <Card key={title} title={title}>
                <p className="text-muted">{text}</p>
              </Card>
            ))}
          </div>
        </section>

        <Card title="How a shift goes">
          <ol className="grid gap-3 sm:grid-cols-5">
            {STEPS.map(({ who, text }, index) => (
              <li key={text} className="grid content-start gap-1.5">
                <span
                  aria-hidden="true"
                  className="grid size-7 place-items-center border border-ink bg-mint text-sm font-bold"
                >
                  {index + 1}
                </span>
                <Tag tone={who === 'Organiser' ? 'pending' : 'accent'}>{who}</Tag>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </Card>
      </Stack>
      <LegalLinks />
    </main>
  );
}
