import type { Mission } from '../../api/schemas/mission';
import { Button, Card, Pill, Toolbar } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { isCovered, type MissionAction, type MissionState } from './missionSteps';
import { PHASE_LABEL, phaseTone } from './missionText';

const PLACES = 2;

function Coverage({ covered }: { covered: boolean }) {
  return (
    <div
      className={`grid gap-1 border-l-4 px-4 py-3.5 ${covered ? 'border-success bg-success-soft text-success' : 'border-pending bg-pending-soft text-pending'}`}
    >
      <span>Opening coverage</span>
      <strong className="text-3xl leading-none tracking-tight">
        {covered ? PLACES : PLACES - 1}
        <span className="text-xl"> / {PLACES}</span>
      </strong>
      <span>{covered ? 'Fully covered' : 'One place uncovered'}</span>
    </div>
  );
}

/** The organiser's side of the scenario: who covers check-in, the decisions waiting on them, and what has happened. */
export function MissionDashboard({
  mission,
  state,
  verifying,
  act,
  onVerify,
}: {
  mission: Mission;
  state: MissionState;
  /** True while the verified shift is being saved. */
  verifying: boolean;
  act: (action: MissionAction) => void;
  onVerify: () => void;
}) {
  const { phase, buddy, remaining, waiting } = state;

  return (
    <Card title="Organiser dashboard" aside={<Pill>{mission.eventName}</Pill>}>
      <Coverage covered={isCovered(state)} />

      <ul className="mt-3 divide-y divide-line">
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span>
            <strong className="block">Check-in lead</strong>
            <span className="text-sm text-muted">{mission.leadName}</span>
          </span>
          <Pill tone="success">Confirmed</Pill>
        </li>
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span>
            <strong className="block">{mission.taskTitle}</strong>
            <span className="text-sm text-muted">{buddy?.name ?? 'Unassigned'}</span>
          </span>
          <Pill tone={phaseTone(phase)}>{PHASE_LABEL[phase]}</Pill>
        </li>
      </ul>

      {phase === 'ready' && (
        <Toolbar className="mt-3">
          <Button
            variant="primary"
            onClick={() => {
              act({ type: 'cancel' });
            }}
          >
            Simulate cancellation
          </Button>
        </Toolbar>
      )}

      {phase === 'late' && buddy && (
        <div className="mt-3">
          <p>
            {buddy.name} can arrive at {formatTime(mission.lateTime)}. Volunteers meet at {formatTime(mission.meetTime)}
            .
          </p>
          <Toolbar className="mt-3">
            {remaining.length > 0 && (
              <Button
                variant="primary"
                onClick={() => {
                  act({ type: 'replace' });
                }}
              >
                Offer to next candidate
              </Button>
            )}
            {!waiting && (
              <Button
                onClick={() => {
                  act({ type: 'wait' });
                }}
              >
                Wait for volunteer
              </Button>
            )}
          </Toolbar>
        </div>
      )}

      {phase === 'arrived' && (
        <Toolbar className="mt-3">
          <Button variant="primary" disabled={verifying} onClick={onVerify}>
            Verify completed shift
          </Button>
        </Toolbar>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <h3 className="font-semibold">Activity log</h3>
        <ol reversed className="mt-2 list-decimal pl-5 text-sm text-muted">
          {state.history.toReversed().map((entry, fromLatest) => (
            <li key={state.history.length - fromLatest} className="py-0.5">
              {entry}
            </li>
          ))}
        </ol>
      </div>
    </Card>
  );
}
