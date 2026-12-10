import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { queryKeys } from '../../api/queryKeys';
import type { Briefing } from '../../api/schemas/briefing';
import { completeBriefing, getBriefing } from '../../api/shifts';
import { Button, Card, Fieldset, Option, Pill, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { Loadable } from '../../shared/Loadable';

/** The scenarios for an offered shift. Finishing them confirms the shift. */
export function BriefingGame({ postingId, shiftId }: { postingId: string; shiftId: string }) {
  const briefing = useQuery({ queryKey: queryKeys.briefing(shiftId), queryFn: () => getBriefing(shiftId) });

  return (
    <Loadable query={briefing} loading="Loading your briefing…" failure="Could not load your briefing.">
      {(loaded) =>
        loaded.scenarios.length > 0 ? (
          <Play postingId={postingId} shiftId={shiftId} briefing={loaded} />
        ) : (
          <ReadAndConfirm postingId={postingId} shiftId={shiftId} briefing={loaded} />
        )
      }
    </Loadable>
  );
}

interface BriefingProps {
  postingId: string;
  shiftId: string;
  briefing: Briefing;
}

/** Records the result, which confirms the shift. `message` is announced once it is saved. */
function useFinishBriefing(postingId: string, shiftId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: ({ score }: { score: number; message: string }) => completeBriefing(shiftId, score),
    onSuccess: (_shift, { message }) => {
      announce(message);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myPassport }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics }),
      ]);
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}

/** The briefing for a task with no scenarios: the volunteer reads what they will do and confirms. */
function ReadAndConfirm({ postingId, shiftId, briefing }: BriefingProps) {
  const { taskTitle, duties } = briefing;
  const finish = useFinishBriefing(postingId, shiftId);

  return (
    <Card title={`${taskTitle} briefing`}>
      <p className="text-muted">This is what you will be doing. Confirming means you have read it.</p>
      <ul className="mt-3 grid list-disc gap-1 pl-5">
        {duties.map((duty) => (
          <li key={duty}>{duty}</li>
        ))}
      </ul>
      <Toolbar className="mt-4">
        <Button
          variant="primary"
          disabled={finish.isPending}
          onClick={() => {
            finish.mutate({ score: 0, message: `Briefing read. Your ${taskTitle} shift is confirmed.` });
          }}
        >
          I have read this, confirm my shift
        </Button>
      </Toolbar>
    </Card>
  );
}

function Play({ postingId, shiftId, briefing }: BriefingProps) {
  const { taskTitle, scenarios } = briefing;
  const finish = useFinishBriefing(postingId, shiftId);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [missed, setMissed] = useState<number[]>([]);

  const scenario = scenarios[step];
  const last = step === scenarios.length - 1;
  if (!scenario) return null;

  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (outcome === 'right') {
      if (last) {
        const score = scenarios.length - missed.length;
        finish.mutate({
          score,
          message: `Briefing done: ${score}/${scenarios.length} first try. Your ${taskTitle} shift is confirmed.`,
        });
        return;
      }
      setStep(step + 1);
      setChoice(null);
      setOutcome('idle');
      return;
    }
    if (choice === null) return;
    if (choice === scenario.answer) {
      setOutcome('right');
    } else {
      setOutcome('wrong');
      setMissed((m) => (m.includes(step) ? m : [...m, step]));
    }
  };

  return (
    <Card
      title={`${taskTitle} briefing`}
      aside={
        <Pill tone="accent">
          Scenario {step + 1} of {scenarios.length}
        </Pill>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-4">
        <Fieldset legend={scenario.prompt}>
          {scenario.options.map((text, i) => (
            <Option
              key={`${step}:${i}`}
              type="radio"
              name="answer"
              required
              checked={choice === i}
              disabled={outcome === 'right'}
              onChange={() => {
                setChoice(i);
                if (outcome === 'wrong') setOutcome('idle');
              }}
              label={text}
            />
          ))}
        </Fieldset>

        {/* One live region for both outcomes, so screen readers hear the coaching either way. */}
        <div role="status">
          {outcome === 'wrong' && (
            <p className="rounded-lg bg-pending-soft px-3 py-2 text-sm text-pending">
              <strong>Not quite.</strong> {scenario.coaching} Pick another answer and try again.
            </p>
          )}
          {outcome === 'right' && (
            <p className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
              <strong>That's it.</strong> {scenario.coaching}
            </p>
          )}
        </div>

        <Toolbar>
          <Button type="submit" variant="primary" disabled={finish.isPending}>
            {outcome === 'right' ? (last ? 'Finish and confirm my shift' : 'Next scenario') : 'Check answer'}
          </Button>
        </Toolbar>
      </form>
    </Card>
  );
}
