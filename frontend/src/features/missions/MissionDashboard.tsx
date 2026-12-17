import { motion } from 'motion/react';
import { useEffect } from 'react';
import type { Mission } from '../../api/schemas/mission';
import { APPEAR, POP } from '../../components/motion';
import { Button, Card, Tag, Toolbar } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { useShake } from '../../shared/useShake';
import { isCovered, type MissionAction, type MissionState } from './missionSteps';
import { PHASE_LABEL, phaseTone } from './missionText';

const PLACES = 2;

function Coverage({ covered }: { covered: boolean }) {
  const [tile, shakeTile] = useShake<HTMLDivElement>();
  const places = covered ? PLACES : PLACES - 1;

  // Losing a place is the moment the organiser must notice, so the tile shakes.
  useEffect(() => {
    if (!covered) shakeTile();
  }, [covered, shakeTile]);

  return (
    <div
      ref={tile}
      className={`grid gap-1 border-l-4 px-4 py-3.5 ${covered ? 'border-success bg-success-soft text-success' : 'border-pending bg-pending-soft text-pending'}`}
    >
      <span>Opening coverage</span>
      <strong className="text-3xl leading-none tracking-tight">
        {/* Keyed so the number drops in afresh each time it changes. */}
        <motion.span key={places} className="inline-block" {...APPEAR}>
          {places}
        </motion.span>
        <span className="text-xl"> / {PLACES}</span>
      </strong>
      <span>{covered ? 'Fully covered' : 'One place uncovered'}</span>
    </div>
  );
}

export function MissionDashboard({
  mission,
  state,
  verifying,
  act,
  onVerify,
}: {
  mission: Mission;
  state: MissionState;
  verifying: boolean;
  act: (action: MissionAction) => void;
  onVerify: () => void;
}) {
  const { phase, buddy, remaining, waiting } = state;

  return (
    <Card title="Organiser dashboard" aside={<Tag>{mission.eventName}</Tag>}>
      <Coverage covered={isCovered(state)} />

      <ul className="mt-3 divide-y divide-line">
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span>
            <strong className="block">Check-in lead</strong>
            <span className="text-sm text-muted">{mission.leadName}</span>
          </span>
          <Tag tone="success">Confirmed</Tag>
        </li>
        <li className="flex items-center justify-between gap-3 py-2.5">
          <span>
            <strong className="block">{mission.taskTitle}</strong>
            <motion.span key={buddy?.name} className="block text-sm text-muted" {...APPEAR}>
              {buddy?.name ?? 'Unassigned'}
            </motion.span>
          </span>
          <motion.span key={phase} className="origin-right" {...POP}>
            <Tag tone={phaseTone(phase)}>{PHASE_LABEL[phase]}</Tag>
          </motion.span>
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
        <motion.div className="mt-3" {...APPEAR}>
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
        </motion.div>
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
            <motion.li
              key={state.history.length - fromLatest}
              className="py-0.5"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {entry}
            </motion.li>
          ))}
        </ol>
      </div>
    </Card>
  );
}
