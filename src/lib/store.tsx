import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { EVENTS, PEOPLE, isEvent, isPerson, type EventId, type PersonId } from './data';
import { initialState, isAppState, type AppState } from './logic';

/** Bump the version when AppState changes shape, so stale saves are ignored rather than misread. */
const STATE_KEY = 'volunteer-passport:state:v1';
const UI_KEY = 'volunteer-passport:ui:v1';

interface Ui {
  person: PersonId;
  event: EventId;
}

const DEFAULT_UI: Ui = { person: 'maya', event: 'ai-night' };

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the demo still works for this session.
  }
}

function loadState(): AppState {
  const saved = read(STATE_KEY);
  return isAppState(saved) ? saved : initialState();
}

function loadUi(): Ui {
  const saved = read(UI_KEY);
  if (typeof saved !== 'object' || saved === null) return DEFAULT_UI;
  const { person, event } = saved as Record<string, unknown>;
  return {
    person: isPerson(person) ? person : DEFAULT_UI.person,
    event: isEvent(event) ? event : DEFAULT_UI.event,
  };
}

interface Store extends Ui {
  state: AppState;
  announcement: string;
  setPerson: (person: PersonId) => void;
  setEvent: (event: EventId) => void;
  /** Apply a change to a draft copy of state and return the message to announce. */
  act: (change: (draft: AppState) => string) => void;
  reset: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Initialisers only read, so StrictMode running them twice is harmless.
  const [state, setState] = useState(loadState);
  const [ui, setUi] = useState(loadUi);
  // An announcement belongs to the page it was made on, so it is dropped once the visitor moves to another.
  const { key: locationKey } = useLocation();
  const [announced, setAnnounced] = useState({ message: '', at: locationKey });
  const announcement = announced.at === locationKey ? announced.message : '';
  const stateRef = useRef(state);
  const uiRef = useRef(ui);

  const commit = useCallback(
    (next: AppState, message: string) => {
      stateRef.current = next;
      setState(next);
      write(STATE_KEY, next);
      setAnnounced({ message, at: locationKey });
    },
    [locationKey],
  );

  const act = useCallback<Store['act']>(
    (change) => {
      const draft = structuredClone(stateRef.current);
      const message = change(draft);
      commit(draft, message);
    },
    [commit],
  );

  const patchUi = useCallback(
    (patch: Partial<Ui>, message: string) => {
      const next = { ...uiRef.current, ...patch };
      uiRef.current = next;
      setUi(next);
      write(UI_KEY, next);
      setAnnounced({ message, at: locationKey });
    },
    [locationKey],
  );

  const store = useMemo<Store>(
    () => ({
      state,
      ...ui,
      announcement,
      act,
      setPerson: (person) => patchUi({ person }, `Now viewing as ${PEOPLE[person].name}.`),
      setEvent: (event) => patchUi({ event }, `Now viewing ${EVENTS[event].name}.`),
      reset: () => {
        patchUi(DEFAULT_UI, '');
        commit(initialState(), 'Demo reset. Everything is back to the starting roster.');
      },
    }),
    [state, ui, announcement, act, patchUi, commit],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
