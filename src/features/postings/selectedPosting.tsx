import { useQuery } from '@tanstack/react-query';
import { createContext, use, useMemo, useState, type ReactNode } from 'react';
import { listPostings } from '../../api/postings';
import { queryKeys } from '../../api/queryKeys';
import type { PostingSummary } from '../../api/schemas/posting';
import { selectClass } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { Loadable } from '../../shared/Loadable';

const STORAGE_KEY = 'volunteer-passport:posting';

function readSavedId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveId(postingId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, postingId);
  } catch {
    // Storage blocked: the choice still holds until the page is reloaded.
  }
}

interface SelectedPosting {
  postingId: string;
  postings: PostingSummary[];
  select: (postingId: string) => void;
}

const SelectedPostingContext = createContext<SelectedPosting | null>(null);

/** Loads the postings and remembers which one the pages below are about. */
export function SelectedPostingProvider({ children }: { children: ReactNode }) {
  const postings = useQuery({ queryKey: queryKeys.postingList, queryFn: listPostings });

  return (
    <Loadable query={postings} loading="Loading events…" failure="Could not load the events.">
      {(list) => <Selection postings={list}>{children}</Selection>}
    </Loadable>
  );
}

function Selection({ postings, children }: { postings: PostingSummary[]; children: ReactNode }) {
  const [chosenId, setChosenId] = useState(readSavedId);
  // A saved choice that is no longer on the list falls back to the first posting.
  const postingId = postings.find((posting) => posting.id === chosenId)?.id ?? postings[0]?.id;

  const value = useMemo(
    () =>
      postingId === undefined
        ? null
        : {
            postingId,
            postings,
            select: (id: string) => {
              saveId(id);
              setChosenId(id);
            },
          },
    [postingId, postings],
  );

  if (!value) return <p className="p-6 text-muted">There are no events to volunteer for yet.</p>;
  return <SelectedPostingContext value={value}>{children}</SelectedPostingContext>;
}

function useSelectedPosting(): SelectedPosting {
  const selected = use(SelectedPostingContext);
  if (!selected) throw new Error('This must be used inside <SelectedPostingProvider>');
  return selected;
}

export const useSelectedPostingId = (): string => useSelectedPosting().postingId;

/** Returns the function that switches the pages to another posting. */
export const useSelectPosting = (): ((postingId: string) => void) => useSelectedPosting().select;

export function PostingPicker() {
  const { postingId, postings, select } = useSelectedPosting();
  const announce = useAnnounce();

  return (
    <label className="grid min-w-0 gap-1">
      <span className="text-xs font-medium text-muted">Event</span>
      <select
        className={selectClass}
        value={postingId}
        onChange={(e) => {
          const chosen = postings.find((posting) => posting.id === e.target.value);
          if (!chosen) return;
          select(chosen.id);
          announce(`Now viewing ${chosen.eventName}.`);
        }}
      >
        {postings.map((posting) => (
          <option key={posting.id} value={posting.id}>
            {posting.eventName}
          </option>
        ))}
      </select>
    </label>
  );
}
