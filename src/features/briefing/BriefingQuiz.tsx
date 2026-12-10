import { useState, type SubmitEvent } from 'react';
import { Button, Card, Fieldset, Option, Pill, Toolbar } from '../../components/ui';
import type { BriefingProps } from './briefingProps';
import { useFinishBriefing } from './useFinishBriefing';

/** One question at a time. A wrong answer gets coaching and another go; only first tries count towards the score. */
export function BriefingQuiz({ postingId, shiftId, briefing }: BriefingProps) {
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
          message: `Quiz done: ${score}/${scenarios.length} first try. Your ${taskTitle} shift is confirmed.`,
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
      title={`${taskTitle} quiz`}
      aside={
        <Pill tone="accent">
          Question {step + 1} of {scenarios.length}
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
            {outcome === 'right' ? (last ? 'Finish and confirm my shift' : 'Next question') : 'Check answer'}
          </Button>
        </Toolbar>
      </form>
    </Card>
  );
}
