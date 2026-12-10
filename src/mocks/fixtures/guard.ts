/** Builds a type guard for one of the fixture id lists, so ids arriving in a request can be checked. */
export const guard =
  <T extends string>(ids: readonly T[]) =>
  (value: unknown): value is T =>
    typeof value === 'string' && (ids as readonly string[]).includes(value);
