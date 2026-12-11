import { Columns, PageHeader } from '../components/ui';
import { EventMetricsCard } from '../features/eventMetrics';
import { CheckInScanner } from '../features/passScanner';
import { useSelectedPostingId } from '../features/postings';
import { CoverageCard, CriteriaCard, Leaderboard, useRoster } from '../features/selection';
import { formatEventDate } from '../shared/lib/formatDate';
import { Loadable } from '../shared/Loadable';
import { PageMeta } from '../shared/PageMeta';

export function Organiser() {
  const postingId = useSelectedPostingId();
  const roster = useRoster(postingId);
  const event = roster.data ? `${roster.data.eventName} · ${formatEventDate(roster.data.date)}. ` : '';

  return (
    <>
      <PageMeta
        title="Organiser"
        description="Shift coverage, selection criteria, the volunteer leaderboard and event metrics."
      />
      <PageHeader
        title="Organiser"
        lead={`${event}Offers follow the leaderboard, and every volunteer can see why they were chosen.`}
      />
      <Loadable query={roster} loading="Loading the roster…" failure="Could not load the roster.">
        {(loaded) => (
          <div className="grid gap-4">
            <Columns>
              <CoverageCard roster={loaded} />
              <CriteriaCard postingId={postingId} />
            </Columns>
            <CheckInScanner postingId={postingId} eventName={loaded.eventName} />
            <Leaderboard postingId={postingId} tasks={loaded.tasks} />
            <EventMetricsCard postingId={postingId} />
          </div>
        )}
      </Loadable>
    </>
  );
}
