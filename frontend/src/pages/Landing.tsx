import { PATHS } from '../app/paths';
import { Brand } from '../components/Brand';
import { ButtonLink, Card, Columns, Stack, Tag } from '../components/ui';
import { LegalLinks } from '../features/legal';
import { PageMeta } from '../shared/PageMeta';

const REPOSITORY_URL = 'https://github.com/d4n1elliu/Roo-Passport';

const FEATURES = [
  {
    title: 'Fair shift allocation',
    text: 'Volunteers apply for a task. Organisers offer places from a scored leaderboard that shows why each person was chosen.',
  },
  {
    title: 'Briefings before the event',
    text: 'A short quiz and a game confirm the shift, so everyone arrives knowing where to be and what to do.',
  },
  {
    title: 'Recognition across events',
    text: 'Each volunteer carries one Passport of verified shifts, points, badges and skills from event to event.',
  },
];

const STEPS = [
  { who: 'Volunteer', text: 'Chooses a task and the times they can help.' },
  { who: 'Organiser', text: 'Sends offers from the leaderboard, with the reason for each one.' },
  { who: 'Volunteer', text: 'Accepts, finishes the briefing and gets an event pass.' },
  { who: 'Organiser', text: 'Scans the pass at the door and verifies the shift afterwards.' },
  { who: 'Volunteer', text: 'Earns points and badges, and shares a certificate.' },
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
          <p className="max-w-xl text-base text-muted">
            A volunteer workspace for the MLAI community in Sydney, built for the Hacks of Kindness hackathon.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink variant="primary" to={PATHS.signIn}>
              Try the demo
            </ButtonLink>
            <a
              className="inline-flex min-h-9 items-center text-sm font-medium text-accent underline"
              href={REPOSITORY_URL}
            >
              View the code on GitHub
            </a>
          </div>
          <p className="text-sm text-muted">No account needed. The demo people are fictional.</p>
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

        <Columns>
          <Card title="How a shift goes">
            <ol className="grid gap-3">
              {STEPS.map(({ who, text }, index) => (
                <li key={text} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center border border-ink bg-mint text-sm font-bold"
                  >
                    {index + 1}
                  </span>
                  <span>
                    <Tag tone={who === 'Organiser' ? 'pending' : 'accent'}>{who}</Tag>
                    <span className="block">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Try it in three minutes">
            <p className="text-muted">
              The sign-in page lists three demo people. Sign in as Maya, a first-time volunteer, as Alex, an experienced
              one, or as Priya, the organiser, and follow a shift from application to certificate.
            </p>
            <p className="mt-3 text-muted">
              Everything you do is saved on a shared demo server, and Reset demo puts it all back.
            </p>
            <div className="mt-4">
              <ButtonLink variant="primary" to={PATHS.signIn}>
                Choose a demo person
              </ButtonLink>
            </div>
          </Card>
        </Columns>
      </Stack>
      <LegalLinks />
    </main>
  );
}
