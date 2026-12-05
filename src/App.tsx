import { useEffect, useState } from 'react';
import { Button, selectClass } from './components/ui';
import { EVENT_IDS, EVENTS, PEOPLE, PERSON_IDS, isEvent, isPerson } from './lib/data';
import { StoreProvider, useStore, VIEWS, type View } from './lib/store';
import { Awards } from './pages/Awards';
import { Game } from './pages/Game';
import { Organiser } from './pages/Organiser';
import { Passport } from './pages/Passport';
import { SharedPassport } from './pages/SharedPassport';
import { Volunteer } from './pages/Volunteer';

const SHARE_PREFIX = '#passport=';

const NAV: Record<View, { label: string; icon: string }> = {
  volunteer: { label: 'Volunteer', icon: '⌂' },
  game: { label: 'Briefing game', icon: '◇' },
  awards: { label: 'Awards', icon: '☆' },
  passport: { label: 'Passport', icon: '▤' },
  organiser: { label: 'Organiser', icon: '⊞' },
};

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (hash.startsWith(SHARE_PREFIX)) return <SharedPassport code={hash.slice(SHARE_PREFIX.length)} />;

  return (
    <StoreProvider>
      <Workspace />
    </StoreProvider>
  );
}

function Workspace() {
  const { view, person, event, announcement } = useStore();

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
            {view === 'volunteer' && <Volunteer />}
            {view === 'game' && <Game />}
            {view === 'awards' && <Awards />}
            {view === 'passport' && <Passport />}
            {view === 'organiser' && <Organiser />}
          </div>
        </div>
      </main>
    </div>
  );
}

function Sidebar() {
  const { view, person, event, setView, setPerson, setEvent, reset } = useStore();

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

        <nav aria-label="Views">
          <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {VIEWS.map((v) => (
              <li key={v} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] font-bold text-muted hover:bg-line hover:text-ink aria-pressed:bg-mint aria-pressed:text-ink md:py-2.5"
                >
                  <span aria-hidden="true" className="w-5 text-center text-base leading-none font-normal">
                    {NAV[v].icon}
                  </span>
                  {NAV[v].label}
                </button>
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
          <p className="mt-2 hidden text-xs text-muted md:block">
            Fictional people. Saved in this browser only.
          </p>
        </div>
      </div>
    </aside>
  );
}
