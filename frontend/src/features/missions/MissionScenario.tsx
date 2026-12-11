import { useState } from 'react';
import type { Mission } from '../../api/schemas/mission';
import { Button, Pill, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { formatTime } from '../../shared/lib/formatDate';
import { PassScanner } from '../passScanner';
import { MissionDashboard } from './MissionDashboard';
import { MissionPhone } from './MissionPhone';
import { missionReducer, readyToScan, startMission, type MissionAction } from './missionSteps';
import { useMissionStamp } from './useMission';

/**
 * The scripted walk-through of a place falling vacant on the day: the organiser's dashboard beside the phone of
 * whichever volunteer is offered it. It runs in the page; only the verified shift at the end is saved.
 */
export function MissionScenario({ mission }: { mission: Mission }) {
  const announce = useAnnounce();
  const stamp = useMissionStamp();
  const [state, setState] = useState(() => startMission({ buddy: mission.buddy, waitlist: mission.waitlist }));

  /** Takes one step and announces what it did. Answers false when the step does not fit the scenario right now. */
  const act = (action: MissionAction): boolean => {
    const next = missionReducer(state, action);
    if (next === state) return false;
    setState(next);
    announce(action.type === 'reset' ? 'Mission restarted.' : (next.history.at(-1) ?? ''));
    return true;
  };

  const scan = (code: string): Promise<boolean> => {
    const accepted = act({ type: 'check-in', code });
    if (!accepted) announce('This code does not match the active event pass.');
    return Promise.resolve(accepted);
  };

  const verify = () => {
    if (!state.buddy) return;
    stamp.mutate(
      { volunteerId: state.buddy.volunteerId, onTime: !state.arrivedLate },
      {
        onSuccess: (credit) => {
          act({ type: 'verify', credit });
        },
      },
    );
  };

  return (
    <section aria-labelledby="mission-scenario-title" className="mt-6">
      <h2 id="mission-scenario-title" className="text-xl leading-tight font-bold tracking-[-0.033em]">
        Organiser demo scenario
      </h2>
      <Toolbar className="mt-2 mb-4 justify-between">
        <p className="text-muted">
          Volunteers meet at {formatTime(mission.meetTime)} for {mission.eventName}. The roster, floor plan and passes
          are simulated.{' '}
          <a href={mission.listingUrl} target="_blank" rel="noreferrer" className="font-medium text-accent underline">
            Official listing ↗<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <Toolbar>
          {state.best !== null && <Pill>Best clean run · {state.best}s</Pill>}
          <Button
            onClick={() => {
              act({ type: 'reset' });
            }}
          >
            Restart mission
          </Button>
        </Toolbar>
      </Toolbar>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid gap-4">
          <MissionDashboard mission={mission} state={state} verifying={stamp.isPending} act={act} onVerify={verify} />
          {readyToScan(state) && <PassScanner busy={false} onCode={scan} />}
        </div>
        <MissionPhone mission={mission} state={state} act={act} />
      </div>
    </section>
  );
}
