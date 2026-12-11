import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorMessage, LoadingMessage } from '../components/ui';

/** Shows a request's loading message, or its error with a retry button, and its children once the data is in. */
export function Loadable<Data>({
  query,
  loading,
  failure,
  children,
}: {
  query: UseQueryResult<Data>;
  /** For example "Loading the roster…". */
  loading: string;
  /** For example "Could not load the roster." The server's own message is added after it. */
  failure: string;
  children: (data: Data) => ReactNode;
}) {
  if (query.isPending) return <LoadingMessage>{loading}</LoadingMessage>;
  if (query.isError) {
    return <ErrorMessage message={`${failure} ${query.error.message}`} onRetry={() => void query.refetch()} />;
  }
  return children(query.data);
}
