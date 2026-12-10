import type { BriefingRecord } from '../../api/schemas/passport';
import { Pill } from '../../components/ui';

/** Past briefing results, newest first. */
export function BriefingHistory({ briefings }: { briefings: BriefingRecord[] }) {
  return (
    <ul className="divide-y divide-line">
      {briefings.toReversed().map((briefing, i) => (
        <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>
            {briefing.eventName} <span className="text-muted">· {briefing.roleTitle}</span>
          </span>
          <Pill tone={briefing.score === briefing.outOf ? 'success' : 'neutral'}>
            {briefing.score}/{briefing.outOf} first try
          </Pill>
        </li>
      ))}
    </ul>
  );
}
