import { motion } from 'motion/react';
import { useState } from 'react';
import { PATHS } from '../app/paths';
import { APPEAR, POP } from '../components/motion';
import { Button, ButtonLink, Card, PageHeader, Toolbar } from '../components/ui';
import { useUser } from '../features/auth';
import { DoorsOpen, MissionScenario, retriesText, useMission, type DrillResult } from '../features/missions';
import { PixelAvatar, usePassport, useRecordPractice } from '../features/passport';
import { useAnnounce } from '../shared/announcer';
import { Loadable } from '../shared/Loadable';
import { PageMeta } from '../shared/PageMeta';

export function Missions() {
  const user = useUser();
  const passport = usePassport();
  const mission = useMission();
  const announce = useAnnounce();
  const recordPractice = useRecordPractice();
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState<DrillResult | null>(null);

  return (
    <>
      <PageMeta
        title="Shift Missions"
        description="Rehearse a shift with the Doors Open game and watch how a place is refilled on the day."
      />
      <PageHeader
        title="Shift Missions"
        lead="Rehearse a shift before the doors open, then watch how a place is refilled on the day."
      />
      <Card title="Play the volunteer briefing game">
        <p>
          Get three stations ready for Hacks of Kindness. Route the queue, help a guest find step-free access and hand
          over catering to the backup.
        </p>
        <p className="mt-3 flex items-center gap-2.5">
          {/* The character is decoration, so the page does not wait for the Passport or report its failure. */}
          {passport.data && (
            <span className="w-7">
              <PixelAvatar avatar={passport.data.avatar} />
            </span>
          )}
          <strong>Playing as {user.name}</strong>
        </p>
        <Toolbar className="mt-4">
          <Button
            variant="primary"
            aria-expanded={playing}
            onClick={() => {
              setPlaying(!playing);
              setResult(null);
            }}
          >
            {playing ? 'Close practice' : 'Play game now'}
          </Button>
          <ButtonLink to={PATHS.awards}>See awards and badges</ButtonLink>
        </Toolbar>

        {playing && (
          <motion.div className="mt-4" {...APPEAR}>
            {result ? (
              <motion.div {...POP} className="origin-left">
                <p>
                  <strong>Practice complete</strong> · {result.seconds}s · {retriesText(result.retries)}
                </p>
                <Toolbar className="mt-3">
                  <Button
                    onClick={() => {
                      setResult(null);
                    }}
                  >
                    Try again
                  </Button>
                </Toolbar>
              </motion.div>
            ) : (
              <DoorsOpen
                finishLabel="Finish practice"
                onDone={(done) => {
                  setResult(done);
                  recordPractice.mutate({ seconds: done.seconds, retries: done.retries });
                  announce(`Practice complete in ${done.seconds}s with ${retriesText(done.retries)}.`);
                }}
              />
            )}
          </motion.div>
        )}
      </Card>
      <Loadable query={mission} loading="Loading the demo scenario…" failure="Could not load the demo scenario.">
        {(loaded) => <MissionScenario mission={loaded} />}
      </Loadable>
    </>
  );
}
