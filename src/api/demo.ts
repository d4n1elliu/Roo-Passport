import { del } from './client';

export const DEMO_DATA_PATH = '/demo/data';

/** Discards everything changed since the demo started. Demo and development servers only. */
export const resetDemoData = (): Promise<void> => del(DEMO_DATA_PATH);
