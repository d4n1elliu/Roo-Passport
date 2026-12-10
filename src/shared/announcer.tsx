import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';

interface AnnounceOptions {
  /** Set when the action ends by moving to another page, so the message is shown there instead of being lost. */
  onNextPage?: boolean;
}

type Announce = (message: string, options?: AnnounceOptions) => void;

const AnnounceContext = createContext<Announce | null>(null);
const AnnouncementContext = createContext('');

/** Holds the one message that confirms the visitor's last action, for the live status region to read out. */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  // An announcement belongs to the page it was made on, so it is dropped once the visitor moves to another.
  const { key: locationKey } = useLocation();
  const [announced, setAnnounced] = useState({ message: '', at: locationKey, onNextPage: false });
  if (announced.onNextPage && announced.at !== locationKey) {
    setAnnounced({ ...announced, at: locationKey, onNextPage: false });
  }
  const announcement = announced.at === locationKey && !announced.onNextPage ? announced.message : '';

  const announce = useCallback<Announce>(
    (message, { onNextPage = false } = {}) => {
      setAnnounced({ message, at: locationKey, onNextPage });
    },
    [locationKey],
  );

  return (
    <AnnounceContext value={announce}>
      <AnnouncementContext value={announcement}>{children}</AnnouncementContext>
    </AnnounceContext>
  );
}

export function useAnnounce(): Announce {
  const announce = use(AnnounceContext);
  if (!announce) throw new Error('useAnnounce must be used inside <AnnouncerProvider>');
  return announce;
}

export const useAnnouncement = (): string => use(AnnouncementContext);
