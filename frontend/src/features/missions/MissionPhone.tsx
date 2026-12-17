import { useEffect } from 'react';
import type { Mission } from '../../api/schemas/mission';
import { Button, Tag } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { useShake } from '../../shared/useShake';
import { EventPass } from '../eventPass';
import { PassportCard } from '../passport';
import { DoorsOpen } from './DoorsOpen';
import { needsRehearsal, type MissionAction, type MissionState } from './missionSteps';
import { PHASE_LABEL, phaseTone, retriesText } from './missionText';

const DEMO_PASS_LENGTH = 8;

/** A pass code for the scenario only. Real passes are issued by the API when a briefing is finished. */
const issueDemoPass = (): string => `VP-${crypto.randomUUID().slice(0, DEMO_PASS_LENGTH).toUpperCase()}`;

function Screen({
  mission,
  state,
  act,
}: {
  mission: Mission;
  state: MissionState;
  act: (action: MissionAction) => void;
}) {
  const { phase, buddy, waiting, rehearsal, passCode, credit } = state;
  const lateTime = formatTime(mission.lateTime);

  if (phase === 'ready' || !buddy) {
    return (
      <>
        <h3 className="font-semibold">{phase === 'ready' ? 'Waiting for a shift offer' : 'No pending offer'}</h3>
        <p className="text-muted">
          {phase === 'ready'
            ? 'If a space opens up, the next eligible volunteer will see an offer here.'
            : 'The organiser’s roster still shows the uncovered place.'}
        </p>
      </>
    );
  }

  if (credit) {
    return (
      <>
        <PassportCard name={buddy.name} tier={credit.tier} points={credit.points} />
        <p>
          <strong>✦ {mission.eventName} stamp</strong> · {mission.hours} verified hours
        </p>
        <p className="text-sm text-muted">The stamp is now in {buddy.name}’s Passport.</p>
      </>
    );
  }

  return (
    <>
      <Tag tone={phaseTone(phase)}>{PHASE_LABEL[phase]}</Tag>
      <h3 className="font-semibold">{phase === 'offered' ? 'A check-in shift opened up' : mission.taskTitle}</h3>
      <p className="text-muted">
        <strong className="text-ink">{phase === 'late' ? lateTime : formatTime(mission.meetTime)}</strong> ·{' '}
        {mission.meetingPlace} · Meet {mission.leadName}
      </p>

      {phase === 'offered' && (
        <div className="grid w-full gap-2">
          <Button
            variant="primary"
            onClick={() => {
              act({ type: 'accept' });
            }}
          >
            Accept and rehearse
          </Button>
          <Button
            onClick={() => {
              act({ type: 'late', arrivesAt: lateTime });
            }}
          >
            I can arrive at {lateTime}
          </Button>
          <Button
            onClick={() => {
              act({ type: 'decline' });
            }}
          >
            Decline offer
          </Button>
        </div>
      )}

      {(phase === 'confirmed' || phase === 'arrived') && (
        <ul className="list-disc pl-5 text-sm">
          {mission.duties.map((duty) => (
            <li key={duty}>{duty}</li>
          ))}
        </ul>
      )}

      {phase === 'late' && (
        <p className="text-muted">
          {waiting ? 'The organiser is waiting for you.' : 'The organiser is reviewing your later arrival time.'}
        </p>
      )}

      {needsRehearsal(state) && (
        <div className="w-full">
          <DoorsOpen
            key={buddy.volunteerId}
            finishLabel="Unlock my event pass"
            onDone={(result) => {
              act({ type: 'finish-rehearsal', result, passCode: issueDemoPass() });
            }}
          />
        </div>
      )}

      {rehearsal && (
        <p>
          <strong>Rehearsal complete</strong> · {rehearsal.seconds}s · {retriesText(rehearsal.retries)}
        </p>
      )}

      {passCode && (
        <div className="w-full">
          <EventPass
            volunteerName={buddy.name}
            taskTitle={mission.taskTitle}
            eventName={mission.eventName}
            code={passCode}
            checkedIn={phase === 'arrived'}
          />
        </div>
      )}

      {phase === 'arrived' && <p className="text-muted">The organiser can now verify your service.</p>}
    </>
  );
}

export function MissionPhone(props: { mission: Mission; state: MissionState; act: (action: MissionAction) => void }) {
  const { state } = props;
  const [next] = state.cast.waitlist;
  const [phone, buzz] = useShake<HTMLElement>();

  // The phone buzzes whenever its screen changes, as a real one would on a new message.
  useEffect(() => {
    if (state.phase !== 'ready') buzz();
  }, [state.phase, buzz]);

  return (
    <section
      ref={phone}
      aria-labelledby="mission-phone-title"
      className="min-w-0 border-2 border-ink bg-canvas shadow-block"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 bg-arcade px-5 py-3 text-white">
        <h2 id="mission-phone-title" className="font-bold">
          Volunteer phone
        </h2>
        <span className="text-sm">{(state.phase === 'ready' ? next : state.buddy)?.name ?? 'Waitlist'}</span>
      </header>
      <div className="grid min-h-56 content-start justify-items-start gap-2.5 p-5">
        <Screen {...props} />
      </div>
    </section>
  );
}
