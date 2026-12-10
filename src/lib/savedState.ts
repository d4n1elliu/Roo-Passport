import { initialState, isAppState, type AppState } from './logic';

/** Bump the version when AppState changes shape, so stale saves are ignored rather than misread. */
const STATE_KEY = 'volunteer-passport:state:v1';

const listeners = new Set<() => void>();
let snapshot: { raw: string | null; state: AppState } | undefined;

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parse(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export const readStored = (key: string): unknown => parse(readRaw(key));

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the value simply is not kept.
  }
}

const toState = (raw: string | null): AppState => {
  const saved = parse(raw);
  return isAppState(saved) ? saved : initialState();
};

/** A fresh copy of the saved roster, safe for the caller to change and pass to saveState. */
export const loadState = (): AppState => toState(readRaw(STATE_KEY));

/**
 * The saved roster as one stable object until storage changes, which is what React needs to subscribe to it.
 * The pages still on the store and the mock API both write here, so each sees the other's changes.
 */
export function stateSnapshot(): AppState {
  const raw = readRaw(STATE_KEY);
  if (snapshot?.raw !== raw) snapshot = { raw, state: toState(raw) };
  return snapshot.state;
}

export function saveState(state: AppState): void {
  writeStored(STATE_KEY, state);
  listeners.forEach((notify) => {
    notify();
  });
}

export function subscribeToState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
