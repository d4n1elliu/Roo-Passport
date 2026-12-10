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
      {(loaded) => <Play postingId={postingId} shiftId={shiftId} briefing={loaded} />}
    </Loadable>
  );
}

function Play({ postingId, shiftId, briefing }: { postingId: string; shiftId: string; briefing: Briefing }) {
  const { roleTitle, scenarios } = briefing;
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [missed, setMissed] = useState<number[]>([]);

  const finish = useMutation({
    mutationFn: (score: number) => completeBriefing(shiftId, score),
    onSuccess: (_shift, score) => {
      announce(`Briefing done: ${score}/${scenarios.length} first try. Your ${roleTitle} shift is confirmed.`);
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

  const scenario = scenarios[step];
  const last = step === scenarios.length - 1;
  if (!scenario) return null;

  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (outcome === 'right') {
      if (last) {
        finish.mutate(scenarios.length - missed.length);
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
      title={`${roleTitle} briefing`}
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
