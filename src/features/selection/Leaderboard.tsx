import { useState } from 'react';
import type { LeaderboardRow, RosterTask } from '../../api/schemas/selection';
import { Button, Card, Pill, selectClass, type Tone } from '../../components/ui';
import { CRITERION_IDS } from '../../rules/scoring';
import { formatPercent } from '../../shared/lib/formatPercent';
import { Loadable } from '../../shared/Loadable';
import { RELIABILITY_LABEL } from '../passport';
import { SHIFT_STATUS } from '../shifts';
import { CRITERIA_TEXT } from './criteriaText';
import { useLeaderboard, useOffer } from './useSelection';

const CHOSEN = 'chosen';
const TOP_RANK = 1;

export function Leaderboard({ postingId, tasks }: { postingId: string; tasks: RosterTask[] }) {
  const [scoreAgainst, setScoreAgainst] = useState<string | null>(null);
  const leaderboard = useLeaderboard(postingId, scoreAgainst);

  return (
    <Card
      title="Volunteer leaderboard"
      aside={
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Score against</span>
          <select
            className={`${selectClass} w-auto`}
            value={scoreAgainst ?? CHOSEN}
            onChange={(e) => {
              setScoreAgainst(e.target.value === CHOSEN ? null : e.target.value);
            }}
          >
            <option value={CHOSEN}>Each applicant's chosen task</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </label>
      }
    >
      <Loadable query={leaderboard} loading="Loading the leaderboard…" failure="Could not load the leaderboard.">
        {(rows) =>
          rows.length === 0 ? (
            <p className="text-muted">Nobody has applied for this event yet.</p>
          ) : (
            <ol className="grid gap-3">
              {rows.map((row) => (
                <Row key={row.volunteerId} postingId={postingId} row={row} />
              ))}
            </ol>
          )
        }
      </Loadable>
    </Card>
  );
}

function standingPill(standing: Exclude<LeaderboardRow['standing'], { kind: 'can-offer' }>): {
  label: string;
  tone: Tone;
} {
  switch (standing.kind) {
    case 'has-shift': {
      const status = SHIFT_STATUS[standing.status];
      return { label: `${standing.taskTitle} · ${status.label}`, tone: status.tone };
    }
    case 'released':
      return { label: 'Released', tone: 'danger' };
    case 'no-show':
      return { label: 'No-show', tone: 'danger' };
    case 'ineligible':
      return { label: standing.reason, tone: 'neutral' };
    case 'task-filled':
      return { label: 'Task filled', tone: 'neutral' };
  }
}

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

function Row({ postingId, row }: { postingId: string; row: LeaderboardRow }) {
  const offer = useOffer(postingId);
  const { metrics: m, standing } = row;
  const facts = [
    plural(m.events, 'event', 'events'),
    `${m.hours} h`,
    `${m.attended}/${m.committed} attended`,
    `${formatPercent(m.showUp)} show-up`,
    `${formatPercent(m.punctuality)} on time`,
    `${m.released} released`,
    plural(m.noShows, 'no-show', 'no-shows'),
    m.briefingAverage === null ? 'no briefing quizzes' : `${formatPercent(m.briefingAverage)} briefing quiz average`,
    `${row.daysWaiting} days waiting`,
  ];
  const pill = standing.kind === 'can-offer' ? null : standingPill(standing);

  return (
    <li className="rounded-lg border border-line p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${
            row.rank === TOP_RANK ? 'bg-ink text-mint' : 'bg-accent-soft text-accent'
          }`}
        >
          <span className="sr-only">Rank </span>#{row.rank}
        </span>
        <div className="min-w-40 flex-1">
          <h3 className="font-semibold">{row.name}</h3>
          <span className="flex flex-wrap gap-1">
            <Pill>{row.history.length > 0 ? 'Returning' : 'Newcomer'}</Pill>
            <Pill>Reliability · {RELIABILITY_LABEL[row.reliability]}</Pill>
            {row.prioritised && <Pill tone="accent">First-timer priority</Pill>}
          </span>
          <p className="text-sm text-muted">
            Chose {[row.chosenTask, ...row.alsoTasks].map((task) => task.title).join(', ')} ·{' '}
            {row.slotLabels.join(', ')}
          </p>
          <p className="text-sm text-muted">Eligible for {row.eligibleTasks.map((task) => task.title).join(', ')}</p>
        </div>
        <p className="text-right leading-none">
          <span className="text-3xl font-semibold tabular-nums">{row.total}</span>
          <span className="text-sm text-muted">/100</span>
          {row.scoredTask.id !== row.chosenTask.id && (
            <span className="mt-1 block text-xs text-muted">for {row.scoredTask.title}</span>
          )}
        </p>
        <div className="flex basis-full justify-start sm:basis-auto sm:justify-end">
          {pill ? (
            <Pill tone={pill.tone}>{pill.label}</Pill>
          ) : (
            <Button
              variant="primary"
              disabled={offer.isPending}
              aria-label={`Offer ${row.scoredTask.title} to ${row.name}`}
              onClick={() => {
                offer.mutate({ taskId: row.scoredTask.id, volunteerId: row.volunteerId });
              }}
            >
              Offer {row.scoredTask.title}
            </Button>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted">{facts.join(' · ')}</p>

      <details className="mt-2 text-sm">
        <summary className="cursor-pointer font-medium">
          Verified event history ({row.history.length})<span className="sr-only"> for {row.name}</span>
        </summary>
        {row.history.length === 0 ? (
          <p className="mt-1 text-muted">No verified shifts yet.</p>
        ) : (
          <>
            <ul className="mt-1 list-disc pl-5">
              {row.history.map((shift, index) => (
                <li key={index}>
                  {shift.eventName} · {shift.taskTitle}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-muted">Verified skills: {row.verifiedSkills.join(' · ')}</p>
          </>
        )}
      </details>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 xl:grid-cols-6">
        {CRITERION_IDS.map((id) => {
          const value = Math.round(row.scores[id] * 100);
          const { label } = CRITERIA_TEXT[id];
          return (
            <li key={id}>
              <div aria-hidden="true" className="flex justify-between gap-2 text-xs">
                <span className="truncate text-muted">{label}</span>
                <span className="font-medium tabular-nums">{value}</span>
              </div>
              <div
                role="img"
                aria-label={`${label}: ${value} out of 100`}
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-accent-soft"
              >
                <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
