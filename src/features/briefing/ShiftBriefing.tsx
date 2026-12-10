import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queryKeys } from '../../api/queryKeys';
import type { Briefing } from '../../api/schemas/briefing';
import { getBriefing } from '../../api/shifts';
import { Loadable } from '../../shared/Loadable';
import { BriefingGame } from './BriefingGame';
import { BriefingQuiz } from './BriefingQuiz';
import { ReadFirst } from './ReadFirst';
import { useFinishBriefing } from './useFinishBriefing';

/** The briefing for an offered shift. Finishing it confirms the shift. */
export function ShiftBriefing({ postingId, shiftId }: { postingId: string; shiftId: string }) {
  const briefing = useQuery({ queryKey: queryKeys.briefing(shiftId), queryFn: () => getBriefing(shiftId) });

  return (
    <Loadable query={briefing} loading="Loading your briefing…" failure="Could not load your briefing.">
      {(loaded) => <Steps postingId={postingId} shiftId={shiftId} briefing={loaded} />}
    </Loadable>
  );
}

/** Two steps: the quiz (or, for a task with none, the points to read), then the matching game. */
function Steps({ postingId, shiftId, briefing }: { postingId: string; shiftId: string; briefing: Briefing }) {
  const { taskTitle, duties, scenarios, game } = briefing;
  const finish = useFinishBriefing(postingId, shiftId);
  /** Set once the first step is done. Zero for a task with no quiz. */
  const [quizScore, setQuizScore] = useState<number | null>(null);

  if (quizScore !== null) {
    const result = scenarios.length > 0 ? `Quiz ${quizScore}/${scenarios.length} first try. ` : '';
    return (
      <BriefingGame
        taskTitle={taskTitle}
        game={game}
        finishing={finish.isPending}
        onDone={() => {
          finish.mutate({
            score: quizScore,
            message: `Briefing done. ${result}Your ${taskTitle} shift is confirmed.`,
          });
        }}
      />
    );
  }
  if (scenarios.length === 0) {
    return (
      <ReadFirst
        taskTitle={taskTitle}
        duties={duties}
        onDone={() => {
          setQuizScore(0);
        }}
      />
    );
  }
  return <BriefingQuiz taskTitle={taskTitle} scenarios={scenarios} onDone={setQuizScore} />;
}
