import { NavLink, Outlet } from 'react-router';
import { Button, selectClass } from '../components/ui';
import { EVENT_IDS, EVENTS, PEOPLE, PERSON_IDS, isEvent, isPerson } from '../lib/data';
import { StoreProvider, useStore } from '../lib/store';
import { PATHS } from './paths';

const NAV = [
  { to: PATHS.volunteer, label: 'Volunteer', icon: '⌂' },
  { to: PATHS.briefing, label: 'Briefing game', icon: '◇' },
  { to: PATHS.awards, label: 'Awards', icon: '☆' },
  { to: PATHS.passport, label: 'Passport', icon: '▤' },
  { to: PATHS.organiser, label: 'Organiser', icon: '⊞' },
];

export function AppShell() {
  return (
    <StoreProvider>
      <Workspace />
    </StoreProvider>
  );
}

function Workspace() {
  const { person, event, announcement } = useStore();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <Sidebar />
      <main id="main" tabIndex={-1} className="min-w-0 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-5xl">
          <p
            role="status"
            className={
              // Stays in the DOM while empty so screen readers pick up the next announcement.
              announcement
                ? 'mb-4 rounded-lg border border-line bg-accent-soft px-3 py-2 text-sm text-accent-strong'
                : 'sr-only'
            }
          >
            {announcement}
          </p>
          {/* Keyed so page-local UI (open panels, form fields, game progress) resets with the context. */}
          <div key={`${person}:${event}`}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

function Sidebar() {
  const { person, event, setPerson, setEvent, reset } = useStore();

  return (
    <aside className="border-b border-line bg-canvas px-4 py-3 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0 md:py-5">
      <div className="flex h-full flex-col gap-3 md:gap-5">
        <div className="flex items-center gap-2.5">
          {/* The MLAI kangaroo from their press kit has a transparent background, so it sits on a teal disc. */}
          <span className="size-10 shrink-0 overflow-hidden rounded-full bg-logo">
            <img src="/mlai-logo.png" alt="" width={40} height={40} className="size-full object-cover" />
          </span>
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight">Roo Passport</div>
            <div className="text-xs text-muted">MLAI volunteer demo</div>
          </div>
        </div>

        <nav aria-label="Main">
          <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {NAV.map(({ to, label, icon }) => (
              <li key={to} className="shrink-0">
                {/* `end` stops Volunteer staying highlighted on the pages nested under its path. */}
                <NavLink
                  to={to}
                  end
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] font-bold text-muted hover:bg-line hover:text-ink aria-[current=page]:bg-mint aria-[current=page]:text-ink md:py-2.5"
                >
                  <span aria-hidden="true" className="w-5 text-center text-base leading-none font-normal">
                    {icon}
                  </span>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <label className="grid min-w-0 gap-1">
            <span className="text-xs font-medium text-muted">Demo event</span>
            <select
              className={selectClass}
              value={event}
              onChange={(e) => {
                if (isEvent(e.target.value)) setEvent(e.target.value);
              }}
            >
              {EVENT_IDS.map((id) => (
                <option key={id} value={id}>
                  {EVENTS[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1">
            <span className="text-xs font-medium text-muted">Demo volunteer</span>
            <select
              className={selectClass}
              value={person}
              onChange={(e) => {
                if (isPerson(e.target.value)) setPerson(e.target.value);
              }}
            >
              {PERSON_IDS.map((id) => (
                <option key={id} value={id}>
                  {PEOPLE[id].name} · {PEOPLE[id].blurb}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="md:mt-auto">
          <Button onClick={reset} className="w-full">
            Reset demo
          </Button>
          <p className="mt-2 hidden text-xs text-muted md:block">Fictional people. Saved in this browser only.</p>
        </div>
      </div>
    </aside>
  );
}
