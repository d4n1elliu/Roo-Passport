/** Shown while the first page's code is still downloading. */
export function PageLoading() {
  return (
    <p role="status" className="p-8 text-muted">
      Loading…
    </p>
  );
}
