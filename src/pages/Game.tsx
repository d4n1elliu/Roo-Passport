import { useState, type SubmitEvent } from 'react';
import { Button, ButtonLink, Card, Fieldset, Option, PageHeader, Pill, Toolbar } from '../components/ui';
import { EVENTS, PEOPLE, ROLES, SCENARIOS, type RoleId } from '../lib/data';
import { assignmentOf } from '../lib/logic';
import { PATHS } from '../app/paths';
import { useStore } from '../lib/store';
import { useVolunteerId } from '../lib/useVolunteerId';

export function Game() {
  const { state, event } = useStore();
  const person = useVolunteerId();
  const mine = assignmentOf(state, event, person);
  const history = state.games.filter((g) => g.person === person);
  const result = history.find((g) => g.event === event);

  return (
    <>
      <PageHeader
        title="Briefing game"
        lead="Three quick scenarios for your role. Get one wrong and you get coaching and another go. Finishing confirms your shift."
      />
      <div className="grid gap-4">
        {mine?.assignment.status === 'offered' ? (
          <Play role={mine.role} />
        ) : mine && result ? (
          <Card title="Briefing complete" aside={<Pill tone="success">Shift confirmed</Pill>}>
            <p>
              You scored <strong>{result.score}/3</strong> on the first try for {ROLES[mine.role].title} at{' '}
              {EVENTS[event].name}.
            </p>
            <Toolbar className="mt-4">
              <ButtonLink variant="primary" to={PATHS.volunteer}>
                Back to my shift
              </ButtonLink>
            </Toolbar>
          </Card>
        ) : (
          <Card title="No briefing waiting">
            <p className="text-muted">
              {PEOPLE[person].name} has no offer to confirm at {EVENTS[event].name}. Choose a task on the Volunteer
              page. Once the organiser sends you an offer, your briefing appears here.
            </p>
            <Toolbar className="mt-4">
              <ButtonLink to={PATHS.volunteer}>Go to Volunteer</ButtonLink>
            </Toolbar>
          </Card>
        )}

        {history.length > 0 && (
          <Card title="Your briefing history">
            <ul className="divide-y divide-line">
              {history.map((g, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {g.eventName} <span className="text-muted">· {ROLES[g.role].title}</span>
                  </span>
                  <Pill tone={g.score === 3 ? 'success' : 'neutral'}>{g.score}/3 first try</Pill>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

function Play({ role: roleId }: { role: RoleId }) {
  const { event, act } = useStore();
  const person = useVolunteerId();
  const scenarios = SCENARIOS[roleId];
  const role = ROLES[roleId];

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
      if (!last) {
        setStep(step + 1);
        setChoice(null);
        setOutcome('idle');
        return;
      }
      const score = scenarios.length - missed.length;
      act((draft) => {
        const a = draft.rosters[event].assignments[roleId];
        if (a) a.status = 'confirmed';
        draft.games.push({ person, event, eventName: EVENTS[event].name, role: roleId, score });
        return `Briefing done: ${score}/3 first try. ${PEOPLE[person].name}'s ${role.title} shift is confirmed.`;
      });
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
      title={`${role.title} briefing`}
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
          <Button type="submit" variant="primary">
            {outcome === 'right' ? (last ? 'Finish and confirm my shift' : 'Next scenario') : 'Check answer'}
          </Button>
        </Toolbar>
      </form>
    </Card>
  );
}
