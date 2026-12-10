import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** The same handlers as the browser worker, for tests that run in Node. */
export const server = setupServer(...handlers);
