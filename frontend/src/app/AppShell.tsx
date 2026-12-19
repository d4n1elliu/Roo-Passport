import { motion, type Transition } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import type { Role } from '../api/schemas/session';
import { Brand } from '../components/Brand';
import { FLAT_SHADOW, PRESS } from '../components/motion';
import { Button } from '../components/ui';
import { Assistant } from '../features/assistant';
import { useSignOut, useUser } from '../features/auth';
import { LegalLinks } from '../features/legal';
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

const MENU_DROP = { opacity: [0, 1], y: [-8, 0] };
const SLIDE: Transition = { duration: 0.18, ease: 'easeOut' };

const ROLE_LABEL: Record<Role, string> = { volunteer: 'Volunteer', organiser: 'Organiser' };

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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow"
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
          <LegalLinks />
        </div>
      </main>
      {/* Keyed so one person's conversation is never shown to the next person to sign in. */}
      {user.role === 'volunteer' && <Assistant key={user.id} />}
    </div>
  );
}

function Sidebar() {
  const reset = useResetDemo();
  const user = useUser();
  const signOut = useSignOut();
  // Only phones use this: from the md width up the menu is always shown and its button is hidden.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const highlightId = useId();

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <aside className="sticky top-0 z-10 max-h-dvh overflow-y-auto border-b border-line bg-canvas px-4 py-3 md:h-screen md:border-r md:border-b-0 md:py-5">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3">
          <Brand />
          <motion.button
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            className="grid size-11 shrink-0 place-items-center rounded-lg border border-ink bg-white text-ink hover:bg-line md:hidden"
            style={{ boxShadow: FLAT_SHADOW }}
            {...PRESS}
            onClick={() => {
              setMenuOpen((open) => !open);
            }}
          >
            <MenuIcon open={menuOpen} />
          </motion.button>
        </div>

        <motion.div
          id={menuId}
          // The menu drops open on a phone. On wider screens it never opens or closes, so nothing moves.
          initial={false}
          animate={menuOpen ? MENU_DROP : undefined}
          className={`${menuOpen ? 'flex' : 'hidden'} flex-col gap-4 pt-4 pb-1 md:flex md:flex-1 md:gap-5 md:pt-5 md:pb-0`}
        >
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {NAV[user.role].map(({ to, label, icon }) => (
                <li key={to}>
                  {/* `end` stops Volunteer staying highlighted on the pages nested under its path. */}
                  <NavLink
                    to={to}
                    end
                    className="relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] font-bold text-muted hover:bg-line hover:text-ink aria-[current=page]:text-ink"
                    onClick={() => {
                      setMenuOpen(false);
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        {/* One shared highlight, so it slides from the old page's link to the new one. */}
                        {isActive && (
                          <motion.span layoutId={highlightId} className="absolute inset-0 bg-mint" transition={SLIDE} />
                        )}
                        <span
                          aria-hidden="true"
                          className="relative w-5 text-center text-base leading-none font-normal"
                        >
                          {icon}
                        </span>
                        <span className="relative">{label}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <PostingPicker />

          <div className="grid gap-2 border-t border-line pt-4 md:mt-auto md:border-t-0 md:pt-0">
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
            <p className="hidden text-xs text-muted md:block">Fictional people. Saved on the demo server.</p>
          </div>
        </motion.div>
      </div>
    </aside>
  );
}

/** Three lines while the menu is closed, a cross while it is open. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
    </svg>
  );
}
