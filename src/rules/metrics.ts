/** Raw counts for one volunteer across every event they have signed up for. */
export interface History {
  committed: number;
  attended: number;
  onTime: number;
  released: number;
  hours: number;
  /** One entry per briefing quiz done: questions right on the first try, and how many there were. */
  briefings: { score: number; outOf: number }[];
}

export interface Metrics {
  events: number;
  hours: number;
  committed: number;
  attended: number;
  onTime: number;
  released: number;
  noShows: number;
  /** null when there is no history to divide by. */
  showUp: number | null;
  punctuality: number | null;
  /** Average share of quiz questions right on the first try, 0 to 1. null when no quiz has been done. */
  briefingAverage: number | null;
}

export function metrics(history: History): Metrics {
  const { committed, attended, onTime, released, hours, briefings } = history;
  return {
    events: attended,
    hours,
    committed,
    attended,
    onTime,
    released,
    // A commitment that was neither attended nor released ahead of time is a no-show.
    noShows: Math.max(0, committed - attended - released),
    showUp: committed ? attended / committed : null,
    punctuality: attended ? onTime / attended : null,
    // Each quiz counts the same however many questions it had.
    briefingAverage: briefings.length
      ? briefings.reduce((sum, { score, outOf }) => sum + score / outOf, 0) / briefings.length
      : null,
  };
}
