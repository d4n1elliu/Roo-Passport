import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { queryKeys } from '../api/queryKeys';
import { useAnnounce } from '../shared/announcer';
import { EVENTS, isEvent, type EventId } from './data';
import { initialState, type AppState } from './logic';
import { readStored, saveState, stateSnapshot, subscribeToState, writeStored } from './savedState';

const UI_KEY = 'volunteer-passport:ui:v1';

interface Ui {
  event: EventId;
}

const DEFAULT_UI: Ui = { event: 'ai-night' };

function loadUi(): Ui {
  const saved = readStored(UI_KEY);
  if (typeof saved !== 'object' || saved === null) return DEFAULT_UI;
  const { event } = saved as Record<string, unknown>;
  return {
    event: isEvent(event) ? event : DEFAULT_UI.event,
  };
}

interface Store extends Ui {
  state: AppState;
  setEvent: (event: EventId) => void;
  /** Apply a change to a draft copy of state and return the message to announce. */
  act: (change: (draft: AppState) => string) => void;
  reset: () => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribeToState, stateSnapshot);
  // The initialiser only reads, so StrictMode running it twice is harmless.
  const [ui, setUi] = useState(loadUi);
  const announce = useAnnounce();
  const queryClient = useQueryClient();
  const uiRef = useRef(ui);

  const commit = useCallback(
    (next: AppState, message: string) => {
      saveState(next);
      announce(message);
      // Pages on the API read the same roster through the mock, so what they have cached is now out of date.
      void queryClient.invalidateQueries({ queryKey: queryKeys.postings });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics });
    },
    [announce, queryClient],
  );

  const act = useCallback<Store['act']>(
    (change) => {
      const draft = structuredClone(stateSnapshot());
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
      writeStored(UI_KEY, next);
      announce(message);
    },
    [announce],
  );

  const store = useMemo<Store>(
    () => ({
      state,
      ...ui,
      act,
      setEvent: (event) => patchUi({ event }, `Now viewing ${EVENTS[event].name}.`),
      reset: () => {
        patchUi(DEFAULT_UI, '');
        commit(initialState(), 'Demo reset. Everything is back to the starting roster.');
      },
    }),
    [state, ui, act, patchUi, commit],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
