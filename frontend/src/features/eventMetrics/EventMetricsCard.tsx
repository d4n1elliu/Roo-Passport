import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import type { EventMetrics, VolunteerActivity } from '../../api/schemas/eventMetrics';
import { getEventMetrics } from '../../api/selection';
import { Card, Metric, Pill } from '../../components/ui';
import { Loadable } from '../../shared/Loadable';
import { SHIFT_STATUS } from '../shifts';

const NONE = '–';

export function EventMetricsCard({ postingId }: { postingId: string }) {
  const metrics = useQuery({ queryKey: queryKeys.eventMetrics(postingId), queryFn: () => getEventMetrics(postingId) });

  return (
    <Card title="Event metrics">
      <Loadable query={metrics} loading="Loading the event metrics…" failure="Could not load the event metrics.">
        {(loaded) => <Loaded metrics={loaded} />}
      </Loadable>
    </Card>
  );
}

function Loaded({ metrics }: { metrics: EventMetrics }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Metric label="Applicants" value={metrics.applicants} />
        <Metric label="Places filled" value={`${metrics.seatsFilled} of ${metrics.seats}`} />
        <Metric label="Briefing done" value={metrics.confirmed} hint="Shifts confirmed" />
        <Metric label="Checked in" value={metrics.checkedIn} />
        <Metric label="Shifts verified" value={metrics.verified} />
        <Metric label="Hours volunteered" value={metrics.hours} hint="Verified shifts" />
        <Metric label="Points awarded" value={metrics.points} />
        <Metric label="Spots released" value={metrics.released.length} />
        <Metric label="No-shows" value={metrics.noShows.length} hint="Recorded by an organiser" />
      </div>

      <h3 className="mt-5 mb-2 font-semibold">What each volunteer did</h3>
      {metrics.volunteers.length === 0 ? (
        <p className="text-muted">Nobody holds a shift at this event yet. Activity appears here once offers go out.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Volunteer
                </th>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Task
                </th>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Status
                </th>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Briefing
                </th>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Hours
                </th>
                <th scope="col" className="py-1.5 pr-3 font-medium">
                  Points
                </th>
                <th scope="col" className="py-1.5 font-medium">
                  Recorded
                </th>
              </tr>
            </thead>
            <tbody>
              {metrics.volunteers.map((volunteer) => (
                <ActivityRow key={volunteer.volunteerId} volunteer={volunteer} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {metrics.released.length > 0 && (
        <p className="mt-3 text-sm text-muted">Released their spot: {metrics.released.join(', ')}.</p>
      )}
      {metrics.noShows.length > 0 && (
        <p className="mt-3 text-sm text-muted">Recorded as a no-show: {metrics.noShows.join(', ')}.</p>
      )}
    </>
  );
}

/** What the organiser ticked when verifying, plus a late flag that is still up. */
function recorded({ late, status, verified }: VolunteerActivity): string {
  const notes = [
    ...(verified?.onTime ? ['On time'] : []),
    ...(verified?.mentored ? ['Mentored a newcomer'] : []),
    ...(verified?.feedback ? ['Positive feedback'] : []),
    ...(late && status === 'confirmed' ? ['Running late'] : []),
  ];
  return notes.length ? notes.join(', ') : NONE;
}

function ActivityRow({ volunteer }: { volunteer: VolunteerActivity }) {
  const { name, taskTitle, status, briefing, verified } = volunteer;
  const shown = SHIFT_STATUS[status];

  return (
    <tr className="border-t border-line">
      <th scope="row" className="py-2 pr-3 font-medium">
        {name}
      </th>
      <td className="py-2 pr-3">{taskTitle}</td>
      <td className="py-2 pr-3">
        <Pill tone={shown.tone}>{shown.label}</Pill>
      </td>
      <td className="py-2 pr-3 tabular-nums">{briefing ? `${briefing.score}/${briefing.outOf}` : NONE}</td>
      <td className="py-2 pr-3 tabular-nums">{verified ? verified.hours : NONE}</td>
      <td className="py-2 pr-3 tabular-nums">{verified ? verified.points : NONE}</td>
      <td className="py-2">{recorded(volunteer)}</td>
    </tr>
  );
}
