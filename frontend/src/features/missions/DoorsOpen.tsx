import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { APPEAR, POP, SPRITE } from '../../components/motion';
import { useShake } from '../../shared/useShake';
import { LEVELS, STATIONS, type DrillResult } from './doorsOpenLevels';

const DOOR_SIDES = ['left', 'right'] as const;
const DOORS_SECONDS = 0.5;
const TASK_TYPE = 'text/plain';
const CLOCK_TICK_MS = 250;
const MS_PER_SECOND = 1000;

const secondsSince = (startedAt: number): number => Math.floor((performance.now() - startedAt) / MS_PER_SECOND);

function StationSprite({ art }: { art: string[] }) {
  return (
    <span aria-hidden="true" className="doors-sprite">
      {Array.from(art.join('')).map((pixel, index) => (
        <i key={index} data-pixel={pixel} />
      ))}
    </span>
  );
}

/**
 * The Doors Open rehearsal: three levels, each one task to take to the right station on a small venue map. The
 * task can be dragged, or picked up and put down by selecting a station, so it works with a keyboard and on
 * touch screens. A wrong station gives a hint and counts as a retry. The clock is for replaying only.
 */
export function DoorsOpen({
  finishLabel,
  onDone,
}: {
  /** The button that ends the last level. */
  finishLabel: string;
  onDone: (result: DrillResult) => void;
}) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [levelIndex, setLevelIndex] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [pickedUp, setPickedUp] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);
  const [message, setMessage] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const continueButton = useRef<HTMLButtonElement>(null);
  const [map, shakeMap] = useShake<HTMLDivElement>();
  const level = LEVELS[levelIndex];
  const finished = cleared && levelIndex === LEVELS.length - 1;

  useEffect(() => {
    if (startedAt === null || finished) return;
    const timer = setInterval(() => {
      setSeconds(secondsSince(startedAt));
    }, CLOCK_TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [startedAt, finished]);

  // Each new level replaces what was on screen, so focus moves to its heading for keyboard and screen reader users.
  useEffect(() => {
    if (startedAt !== null) heading.current?.focus();
  }, [startedAt, levelIndex]);

  useEffect(() => {
    if (cleared) continueButton.current?.focus({ preventScroll: true });
  }, [cleared]);

  if (startedAt === null) {
    return (
      <section className="doors-drill">
        <h3 className="doors-title">Ready for doors open?</h3>
        <p>Clear three levels before the opening briefing. Aim for 60 seconds and finish at your own pace.</p>
        <button
          type="button"
          className="doors-action"
          onClick={() => {
            setStartedAt(performance.now());
          }}
        >
          ▶ Start the rehearsal
        </button>
      </section>
    );
  }
  if (!level) return null;

  const endDrag = () => {
    setDragging(false);
    setHovered(null);
  };

  const place = (stationId: string) => {
    if (cleared) return;
    if (level.stationId !== stationId) {
      setRetries(retries + 1);
      setMessage(level.hint);
      shakeMap();
      return;
    }
    // Never zero, so a finished run always shows a time.
    setSeconds(Math.max(1, secondsSince(startedAt)));
    setCleared(true);
    setPickedUp(false);
    setMessage(level.outcome);
  };

  const next = () => {
    if (finished) {
      onDone({ seconds, retries });
      return;
    }
    setLevelIndex(levelIndex + 1);
    setCleared(false);
    setMessage('');
  };

  return (
    <section
      className="doors-drill relative overflow-hidden"
      aria-label="Doors Open rehearsal"
      data-dragging={dragging}
    >
      {/* The rehearsal opens like its name: two doors slide apart. They are decoration and take no clicks. */}
      {DOOR_SIDES.map((side) => (
        <motion.span
          key={side}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-10 w-1/2 bg-arcade ${side === 'left' ? 'left-0 origin-left' : 'right-0 origin-right'}`}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ ...SPRITE, duration: DOORS_SECONDS }}
        />
      ))}
      <ol className="doors-progress" aria-label="Level progress">
        {LEVELS.map((item, step) => {
          const status =
            step < levelIndex || (step === levelIndex && cleared)
              ? 'Cleared'
              : step === levelIndex
                ? 'Current'
                : 'Locked';
          return (
            <li key={item.stationId} data-status={status} aria-current={step === levelIndex ? 'step' : undefined}>
              <strong>
                {step + 1}. {item.name}
              </strong>
              <small>{status}</small>
            </li>
          );
        })}
      </ol>

      <div className="doors-hud">
        <h3 ref={heading} tabIndex={-1} className="doors-title">
          {finished ? 'Ready to open' : `Level ${levelIndex + 1} of ${LEVELS.length} · ${level.name}`}
        </h3>
        <span className="doors-score">
          {seconds}s · {levelIndex + Number(cleared)}/{LEVELS.length} cleared
        </span>
      </div>

      {!cleared && (
        // Keyed by level so each new task card drops in. The card itself keeps the browser's own drag and drop.
        <motion.div key={levelIndex} {...APPEAR}>
          <button
            type="button"
            className="doors-ticket"
            draggable
            aria-pressed={pickedUp}
            onDragStart={(e) => {
              e.dataTransfer.setData(TASK_TYPE, level.stationId);
              e.dataTransfer.effectAllowed = 'move';
              setPickedUp(true);
              setDragging(true);
            }}
            onDragEnd={endDrag}
            onClick={() => {
              setPickedUp(!pickedUp);
              setMessage('');
            }}
          >
            <span className="doors-grip" aria-hidden="true">
              ⠿
            </span>
            <span className="doors-ticket-copy">
              <span className="doors-ticket-label">{pickedUp ? 'Task picked up' : 'Drag this task'}</span>
              <strong>{level.title}</strong>
              <small>{level.detail}</small>
            </span>
          </button>
          <p className="doors-route">
            <span aria-hidden="true">▼</span>
            {dragging
              ? 'Drop onto a station below'
              : pickedUp
                ? 'Select a station below'
                : 'Drag to a station, or select the task and then a station'}
          </p>
        </motion.div>
      )}

      <div
        ref={map}
        className="doors-map"
        role="group"
        aria-label="Practice venue map"
        data-armed={pickedUp && !cleared}
      >
        {STATIONS.map((station) => {
          const stationLevel = LEVELS.findIndex((item) => item.stationId === station.id);
          const ready = stationLevel < levelIndex || (cleared && stationLevel === levelIndex);
          return (
            <button
              key={station.id}
              type="button"
              className="doors-station"
              data-ready={ready}
              data-hovered={hovered === station.id}
              disabled={cleared}
              onDragOver={(e) => {
                if (!dragging) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                setHovered(station.id);
              }}
              onDragLeave={() => {
                setHovered(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                endDrag();
                place(station.id);
              }}
              onClick={() => {
                if (pickedUp) place(station.id);
                else setMessage('Pick up the yellow task card first.');
              }}
            >
              <StationSprite art={station.art} />
              <span className="doors-station-copy">
                <strong>{station.name}</strong>
                <small>{ready ? station.ready : station.waiting}</small>
              </span>
              {!cleared && (
                <span className="doors-drop-label" aria-hidden="true">
                  {hovered === station.id ? 'Release to drop' : 'Drop here'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="doors-feedback" role="status" data-cleared={cleared}>
        {cleared && <strong>Level cleared. </strong>}
        {message}
      </p>

      {cleared && (
        <motion.button ref={continueButton} type="button" className="doors-action" onClick={next} {...POP}>
          {finished ? finishLabel : 'Next level'}
        </motion.button>
      )}
    </section>
  );
}
