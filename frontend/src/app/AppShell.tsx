import { NavLink, Outlet } from 'react-router';
import type { Role } from '../api/schemas/session';
import { Brand } from '../components/Brand';
import { Button } from '../components/ui';
import { API_MOCK_ENABLED } from '../config';
import { useSignOut, useUser } from '../features/auth';
import { PostingPicker, SelectedPostingProvider, useSelectedPostingId } from '../features/postings';
import { AnnouncerProvider, useAnnouncement } from '../shared/announcer';
import { PATHS } from './paths';
import { useResetDemo } from './useResetDemo';

const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  volunteer: [
    { to: PATHS.volunteer, label: 'Volunteer', icon: '⌂' },
    { to: PATHS.briefing, label: 'Briefing', icon: '◇' },
    { to: PATHS.missions, label: 'Missions', icon: '▷' },
    { to: PATHS.awards, label: 'Awards', icon: '☆' },
    { to: PATHS.passport, label: 'Passport', icon: '▤' },
  ],
  organiser: [
    { to: PATHS.organiser, label: 'Organiser', icon: '⊞' },
    { to: PATHS.hiring, label: 'Hiring', icon: '＋' },
  ],
};

const ROLE_LABEL: Record<Role, string> = { volunteer: 'Volunteer', organiser: 'Organiser' };

/** The mock keeps what changes in the browser's own storage. A real API keeps it for everyone who signs in. */
const SAVED_WHERE = API_MOCK_ENABLED ? 'Saved in this browser only.' : 'Saved on the demo server.';

export function AppShell() {
  return (
    <AnnouncerProvider>
      <SelectedPostingProvider>
        <Workspace />
      </SelectedPostingProvider>
    </AnnouncerProvider>
  );
}

function Workspace() {
  const postingId = useSelectedPostingId();
  const announcement = useAnnouncement();
  const user = useUser();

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
          <div key={`${user.id}:${postingId}`}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

function Sidebar() {
  const reset = useResetDemo();
  const user = useUser();
  const signOut = useSignOut();

  return (
    <aside className="border-b border-line bg-canvas px-4 py-3 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0 md:py-5">
      <div className="flex h-full flex-col gap-3 md:gap-5">
        <Brand />

        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
            {NAV[user.role].map(({ to, label, icon }) => (
              <li key={to} className="shrink-0">
                {/* `end` stops Volunteer staying highlighted on the pages nested under its path. */}
                <NavLink
                  to={to}
                  end
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[15px] font-bold text-muted hover:bg-line hover:text-ink aria-[current=page]:bg-mint aria-[current=page]:text-ink md:gap-3 md:px-3 md:py-2.5"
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

        <PostingPicker />

        <div className="grid gap-2 md:mt-auto">
          <p className="text-sm leading-tight">
            <span className="block text-xs text-muted">Signed in as</span>
            <span className="font-semibold">{user.name}</span> · {ROLE_LABEL[user.role]}
          </p>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
            <Button
              disabled={signOut.isPending}
              onClick={() => {
                signOut.mutate();
              }}
            >
              Sign out
            </Button>
            <Button
              disabled={reset.isPending}
              onClick={() => {
                reset.mutate();
              }}
            >
              Reset demo
            </Button>
          </div>
          <p className="hidden text-xs text-muted md:block">Fictional people. {SAVED_WHERE}</p>
        </div>
      </div>
    </aside>
  );
}
