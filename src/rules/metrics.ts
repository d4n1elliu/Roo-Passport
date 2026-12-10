/** Raw counts for one volunteer across every event they have signed up for. */
export interface History {
  committed: number;
  attended: number;
  onTime: number;
  released: number;
  hours: number;
  /** First-try briefing scores, one per briefing played. */
  briefingScores: number[];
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
  gameAvg: number | null;
}

export function metrics(history: History): Metrics {
  const { committed, attended, onTime, released, hours, briefingScores } = history;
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
    gameAvg: briefingScores.length ? briefingScores.reduce((sum, s) => sum + s, 0) / briefingScores.length : null,
  };
}
