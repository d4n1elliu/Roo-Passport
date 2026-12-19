import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { LEGAL_PATHS } from '../features/legal';
import { AppShell } from './AppShell';
import { RequireRole, RequireSession, RoleHome, SignInRoute } from './guards';
import { NotAuthorisedPage } from './NotAuthorisedPage';
import { NotFoundPage } from './NotFoundPage';
import { PageLoading } from './PageLoading';
import { CERTIFICATE_ROUTE, PATHS, SHIFT_CERTIFICATE_ROUTE } from './paths';
import { RouteError } from './RouteError';

/** A route whose code is downloaded on first visit and which shows its own error screen if it fails. */
const page = (path: string, load: () => Promise<ComponentType>): RouteObject => ({
  path,
  ErrorBoundary: RouteError,
  lazy: async () => ({ Component: await load() }),
});

export const routes: RouteObject[] = [
  { path: PATHS.signIn, Component: SignInRoute },
  {
    ...page(CERTIFICATE_ROUTE, () => import('../pages/SharedPassport').then((m) => m.SharedPassport)),
    HydrateFallback: PageLoading,
  },
  {
    ...page(SHIFT_CERTIFICATE_ROUTE, () => import('../pages/Certificate').then((m) => m.Certificate)),
    HydrateFallback: PageLoading,
  },
  ...[
    page(LEGAL_PATHS.terms, () => import('../pages/Terms').then((m) => m.Terms)),
    page(LEGAL_PATHS.privacy, () => import('../pages/Privacy').then((m) => m.Privacy)),
    page(LEGAL_PATHS.accessibility, () => import('../pages/Accessibility').then((m) => m.Accessibility)),
  ].map((legal) => ({ ...legal, HydrateFallback: PageLoading })),
  {
    path: '/',
    Component: RequireSession,
    HydrateFallback: PageLoading,
    children: [
      {
        Component: AppShell,
        children: [
          { index: true, Component: RoleHome },
          {
            element: <RequireRole role="volunteer" />,
            children: [
              page(PATHS.volunteer, () => import('../pages/Volunteer').then((m) => m.Volunteer)),
              page(PATHS.briefing, () => import('../pages/Briefing').then((m) => m.Briefing)),
              page(PATHS.missions, () => import('../pages/Missions').then((m) => m.Missions)),
              page(PATHS.awards, () => import('../pages/Awards').then((m) => m.Awards)),
              page(PATHS.passport, () => import('../pages/Passport').then((m) => m.Passport)),
            ],
          },
          {
            element: <RequireRole role="organiser" />,
            children: [
              page(PATHS.organiser, () => import('../pages/Organiser').then((m) => m.Organiser)),
              page(PATHS.hiring, () => import('../pages/Hiring').then((m) => m.Hiring)),
            ],
          },
          { path: PATHS.notAuthorised, Component: NotAuthorisedPage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
];
