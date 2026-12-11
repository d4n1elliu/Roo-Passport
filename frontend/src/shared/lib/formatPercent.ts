/** "75%" from 0.75, or a dash when there is no history to calculate a rate from. */
export const formatPercent = (ratio: number | null): string => (ratio === null ? '–' : `${Math.round(ratio * 100)}%`);
