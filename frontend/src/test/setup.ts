import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from '../mocks/server';

/**
 * How long a test waits for something to appear. The default of one second is shorter than a first render can take
 * when the machine is busy, which made tests fail at random. A passing test still moves on as soon as it appears.
 */
const WAIT_FOR_SCREEN_MS = 5000;

configure({ asyncUtilTimeout: WAIT_FOR_SCREEN_MS });

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
