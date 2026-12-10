import type { Posting } from '../../api/schemas/posting';
import { Card, Facts, Pill } from '../../components/ui';
import { formatEventDate, formatTime } from '../../shared/lib/formatDate';
import { optionNotes } from './taskText';

export function PostingOverview({ posting }: { posting: Posting }) {
  return (
    <Card
      title={posting.eventName}
      aside={posting.listingUrl ? <Pill tone="pending">Demo roster</Pill> : <Pill tone="accent">MLAI event</Pill>}
    >
      <Facts
        items={[
          ['When', formatEventDate(posting.date)],
          ['Volunteers meet', `${formatTime(posting.meetTime)} · about ${posting.hours} hours`],
          ['Hosted by', posting.host],
        ]}
      />
      <OptionNotes notes={optionNotes(posting)} />
      {posting.listingUrl && (
        <p className="mt-3 text-xs text-muted">
          This is a real Sydney event, but the roster, times and tasks here are made up for the demo and are not
          affiliated with the organisers.{' '}
          <a className="font-medium text-accent underline" href={posting.listingUrl} target="_blank" rel="noreferrer">
            Official listing (opens in a new tab)
          </a>
        </p>
      )}
    </Card>
  );
}

function OptionNotes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="mt-3 grid gap-1 text-sm">
      {notes.map((note) => (
        <li key={note} className="rounded-lg bg-accent-soft px-3 py-1.5 text-accent">
          {note}
        </li>
      ))}
    </ul>
  );
}
