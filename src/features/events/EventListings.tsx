import type { Event, EventKind } from '../../api/schemas/event';
import { Button, Card, Pill } from '../../components/ui';
import { eventWhen } from './eventWhen';
import { useEvents } from './useEvents';

const KIND_LABEL: Record<EventKind, string> = {
  hackathon: 'Hackathon',
  conference: 'Conference',
  meetup: 'Meetup',
};

export function EventListings() {
  const { data: events, isPending, isError, error, refetch } = useEvents();

  return (
    <Card title="Sydney event listings">
      <p className="-mt-2 mb-4 text-sm text-muted">
        Each link opens the organiser&apos;s own page in a new tab. This demo is not affiliated with the organisers.
      </p>
      {isPending ? (
        <p role="status" className="text-muted">
          Loading events…
        </p>
      ) : isError ? (
        <div role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          <p>Could not load the event listings. {error.message}</p>
          <Button className="mt-2" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : events.length === 0 ? (
        <p className="text-muted">No events are listed yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {events.map((event) => (
            <EventListing key={event.id} event={event} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function EventListing({ event }: { event: Event }) {
  return (
    <li className="flex flex-col items-start gap-1.5 rounded-lg border border-line p-4">
      <h3 className="font-semibold">
        <a
          href={event.listingUrl}
          target="_blank"
          rel="noreferrer"
          className="text-accent underline underline-offset-2 hover:text-accent-strong"
        >
          {event.name} <span className="sr-only">(opens in a new tab)</span>
          <ExternalLinkIcon />
        </a>
      </h3>
      <Pill tone="accent">{KIND_LABEL[event.kind]}</Pill>
      <p className="text-sm">{eventWhen(event)}</p>
      <p className="text-sm text-muted">{event.venue}</p>
    </li>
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
