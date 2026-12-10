import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getMyMetrics } from '../../api/volunteers';
import { Card, ErrorMessage, LoadingMessage, Metric } from '../../components/ui';
import { formatPercent } from '../../shared/lib/formatPercent';

const NO_HISTORY = 'No history yet';

export function TrackRecord() {
  const {
    data: metrics,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.myMetrics,
    queryFn: getMyMetrics,
  });

  return (
    <Card title="Your track record">
      {isPending ? (
        <LoadingMessage>Loading your track record…</LoadingMessage>
      ) : isError ? (
        <ErrorMessage message={`Could not load your track record. ${error.message}`} onRetry={() => void refetch()} />
      ) : (
        <div className="grid grid-cols-3 gap-3">
          <Metric label="Events done" value={metrics.events} />
          <Metric
            label="Show-up rate"
            value={formatPercent(metrics.showUp)}
            hint={metrics.showUp === null ? NO_HISTORY : undefined}
          />
          <Metric
            label="On-time rate"
            value={formatPercent(metrics.punctuality)}
            hint={metrics.punctuality === null ? NO_HISTORY : undefined}
          />
        </div>
      )}
    </Card>
  );
}
