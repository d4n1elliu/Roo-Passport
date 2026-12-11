import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ApiError } from './api/client';
import { routes } from './app/routes';
import { API_MOCK_ENABLED } from './config';
import './index.css';

const MAX_RETRIES = 2;
const FIRST_SERVER_ERROR = 500;

/** A 4xx answer will not change on a second try, so only network failures and server errors are retried. */
const shouldRetry = (failures: number, error: Error): boolean =>
  failures < MAX_RETRIES && !(error instanceof ApiError && error.status < FIRST_SERVER_ERROR);

const router = createBrowserRouter(routes);
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });

/** The mock is imported on demand so a build that talks to a real backend does not ship it. */
async function startMockApi(): Promise<void> {
  if (!API_MOCK_ENABLED) return;
  const { worker } = await import('./mocks/browser');
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

await startMockApi();

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
