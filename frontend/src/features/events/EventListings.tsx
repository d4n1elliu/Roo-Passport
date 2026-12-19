import { motion } from 'motion/react';
import { useState } from 'react';
import type { Event, EventKind } from '../../api/schemas/event';
import { BLOCK_SHADOW, LIFT } from '../../components/motion';
import { Card, Tag } from '../../components/ui';
import { Loadable } from '../../shared/Loadable';
import { eventWhen } from './eventWhen';
import { useEvents } from './useEvents';

const KIND_LABEL: Record<EventKind, string> = {
  hackathon: 'Hackathon',
  conference: 'Conference',
  meetup: 'Meetup',
};

/** Today where the visitor is, written the way the API writes a date, so the two compare as text. */
function localToday(): string {
  const now = new Date();
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

/** Events still to come in date order, then the ones that have ended, latest first. The API lists them by date. */
function upcomingFirst(events: Event[], today: string): Event[] {
  const ended = (event: Event) => event.endDate < today;
  return [...events.filter((event) => !ended(event)), ...events.filter(ended).toReversed()];
}

export function EventListings() {
  const events = useEvents();
  const [today] = useState(localToday);

  return (
    <Card title="Event listings">
      <p className="-mt-2 mb-4 text-sm text-muted">
        Each link opens the organiser&apos;s own page in a new tab. Cover images are the organisers&apos; own. This demo
        is not affiliated with them.
      </p>
      <Loadable query={events} loading="Loading events…" failure="Could not load the event listings.">
        {(list) =>
          list.length === 0 ? (
            <p className="text-muted">No events are listed yet.</p>
          ) : (
            <ul className="grid gap-4 pr-1 pb-1 sm:grid-cols-2">
              {upcomingFirst(list, today).map((event) => (
                <EventListing key={event.id} event={event} over={event.endDate < today} />
              ))}
            </ul>
          )
        }
      </Loadable>
    </Card>
  );
}

function EventListing({ event, over }: { event: Event; over: boolean }) {
  return (
    <motion.li
      className="flex min-w-0 flex-col border-2 border-ink bg-white"
      style={{ boxShadow: BLOCK_SHADOW }}
      {...LIFT}
    >
      <a href={event.listingUrl} target="_blank" rel="noreferrer" className="group block">
        <EventCover name={event.name} coverUrl={event.coverUrl} background={event.coverBackground} />
        <div className="flex items-start justify-between gap-2.5 px-3.5 pt-3 pb-1">
          <h3 className="font-display text-xl leading-tight font-semibold underline-offset-4 group-hover:underline">
            {event.name} <span className="sr-only">(opens in a new tab)</span>
          </h3>
          <ExternalLinkIcon />
        </div>
      </a>
      <div className="flex flex-col items-start gap-1.5 px-3.5 pt-1 pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-[5px] bg-indigo-soft px-1.5 py-0.5 text-xs text-indigo">
            {KIND_LABEL[event.kind]}
          </span>
          {over && <Tag>Past event</Tag>}
        </div>
        <p className="text-sm text-muted">{eventWhen(event)}</p>
        <p className="text-sm text-muted">{event.venue}</p>
      </div>
    </motion.li>
  );
}

/**
 * The organiser's cover image over a panel with the event name. The image is decorative and comes from another
 * site, so if it is missing or fails to load the name is what shows.
 */
function EventCover({
  name,
  coverUrl,
  background,
}: {
  name: string;
  coverUrl: string | null;
  background: string | null;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="relative grid aspect-video place-items-center overflow-hidden border-b-2 border-ink bg-navy text-white">
      <span aria-hidden="true" className="p-4 text-center font-display text-2xl leading-tight font-semibold">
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
          // The colour shows beside a cover that is narrower than the card. It also hides the name underneath.
          style={background ? { backgroundColor: background } : undefined}
          className="absolute inset-0 size-full bg-navy object-contain"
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
      className="mt-1.5 size-3 shrink-0 text-indigo"
    >
      <path d="M4 2h6v6M10 2 2 10" />
    </svg>
  );
}
