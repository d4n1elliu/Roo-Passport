import type { ComponentType } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { PageLoading } from './PageLoading';
import { CERTIFICATE_ROUTE, PATHS } from './paths';
import { RouteError } from './RouteError';

/** A route whose code is downloaded on first visit and which shows its own error screen if it fails. */
const page = (path: string, load: () => Promise<ComponentType>): RouteObject => ({
  path,
  ErrorBoundary: RouteError,
  lazy: async () => ({ Component: await load() }),
});

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    HydrateFallback: PageLoading,
    children: [
      { index: true, element: <Navigate to={PATHS.volunteer} replace /> },
      page(PATHS.volunteer, () => import('../pages/Volunteer').then((m) => m.Volunteer)),
      page(PATHS.briefing, () => import('../pages/Game').then((m) => m.Game)),
      page(PATHS.awards, () => import('../pages/Awards').then((m) => m.Awards)),
      page(PATHS.passport, () => import('../pages/Passport').then((m) => m.Passport)),
      page(PATHS.organiser, () => import('../pages/Organiser').then((m) => m.Organiser)),
      { path: '*', Component: NotFoundPage },
    ],
  },
  {
    ...page(CERTIFICATE_ROUTE, () => import('../pages/SharedPassport').then((m) => m.SharedPassport)),
    HydrateFallback: PageLoading,
  },
];
