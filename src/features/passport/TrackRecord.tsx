import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getMyMetrics } from '../../api/volunteers';
import { Card, Metric } from '../../components/ui';
import { formatPercent } from '../../shared/lib/formatPercent';
import { Loadable } from '../../shared/Loadable';

const NO_HISTORY = 'No history yet';

export function TrackRecord() {
  const metrics = useQuery({ queryKey: queryKeys.myMetrics, queryFn: getMyMetrics });

  return (
    <Card title="Your track record">
      <Loadable query={metrics} loading="Loading your track record…" failure="Could not load your track record.">
        {({ events, showUp, punctuality }) => (
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Events done" value={events} />
            <Metric
              label="Show-up rate"
              value={formatPercent(showUp)}
              hint={showUp === null ? NO_HISTORY : undefined}
            />
            <Metric
              label="On-time rate"
              value={formatPercent(punctuality)}
              hint={punctuality === null ? NO_HISTORY : undefined}
            />
          </div>
        )}
      </Loadable>
    </Card>
  );
}
