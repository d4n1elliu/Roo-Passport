import { useState } from 'react';
import type { Event, EventKind } from '../../api/schemas/event';
import { Card, Pill } from '../../components/ui';
import { Loadable } from '../../shared/Loadable';
import { eventWhen } from './eventWhen';
import { useEvents } from './useEvents';

const KIND_LABEL: Record<EventKind, string> = {
  hackathon: 'Hackathon',
  conference: 'Conference',
  meetup: 'Meetup',
};

export function EventListings() {
  const events = useEvents();

  return (
    <Card title="Sydney event listings">
      <p className="-mt-2 mb-4 text-sm text-muted">
        Each link opens the organiser&apos;s own page in a new tab. Cover images are the organisers&apos; own. This demo
        is not affiliated with them.
      </p>
      <Loadable query={events} loading="Loading events…" failure="Could not load the event listings.">
        {(list) =>
          list.length === 0 ? (
            <p className="text-muted">No events are listed yet.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map((event) => (
                <EventListing key={event.id} event={event} />
              ))}
            </ul>
          )
        }
      </Loadable>
    </Card>
  );
}

function EventListing({ event }: { event: Event }) {
  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-line">
      <a href={event.listingUrl} target="_blank" rel="noreferrer" className="group block">
        <EventCover name={event.name} coverUrl={event.coverUrl} />
        <h3 className="px-4 pt-3 font-semibold text-accent underline underline-offset-2 group-hover:text-accent-strong">
          {event.name} <span className="sr-only">(opens in a new tab)</span>
          <ExternalLinkIcon />
        </h3>
      </a>
      <div className="flex flex-col items-start gap-1.5 px-4 pt-1.5 pb-4">
        <Pill tone="accent">{KIND_LABEL[event.kind]}</Pill>
        <p className="text-sm">{eventWhen(event)}</p>
        <p className="text-sm text-muted">{event.venue}</p>
      </div>
    </li>
  );
}

/**
 * The organiser's cover image over a panel with the event name. The image is decorative and comes from another
 * site, so if it is missing or fails to load the name is what shows.
 */
function EventCover({ name, coverUrl }: { name: string; coverUrl: string | null }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative grid aspect-video place-items-center overflow-hidden bg-ink text-white">
      <span aria-hidden="true" className="p-4 text-center text-xl font-semibold">
        {name}
      </span>
      {coverUrl && !failed && (
        <img
          src={coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            setFailed(true);
          }}
          className="absolute inset-0 size-full bg-ink object-contain"
        />
      )}
    </div>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="ml-1 inline size-3"
    >
      <path d="M4 2h6v6M10 2 2 10" />
    </svg>
  );
}
