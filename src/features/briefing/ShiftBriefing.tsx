import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { getBriefing } from '../../api/shifts';
import { Loadable } from '../../shared/Loadable';
import { BriefingQuiz } from './BriefingQuiz';
import { ReadAndConfirm } from './ReadAndConfirm';

/** The briefing for an offered shift: its quiz, or the points to read when the task has none. Finishing confirms the shift. */
export function ShiftBriefing({ postingId, shiftId }: { postingId: string; shiftId: string }) {
  const briefing = useQuery({ queryKey: queryKeys.briefing(shiftId), queryFn: () => getBriefing(shiftId) });

  return (
    <Loadable query={briefing} loading="Loading your briefing…" failure="Could not load your briefing.">
      {(loaded) =>
        loaded.scenarios.length > 0 ? (
          <BriefingQuiz postingId={postingId} shiftId={shiftId} briefing={loaded} />
        ) : (
          <ReadAndConfirm postingId={postingId} shiftId={shiftId} briefing={loaded} />
        )
      }
    </Loadable>
  );
}
