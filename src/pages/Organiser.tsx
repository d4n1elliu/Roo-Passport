import { useState, type SubmitEvent } from 'react';
import { Button, Card, Columns, Option, PageHeader, Pill, Toolbar, selectClass } from '../components/ui';
import {
  CRITERIA,
  EVENTS,
  PEOPLE,
  ROLE_IDS,
  ROLES,
  SLOTS,
  isPerson,
  isRole,
  pointsFor,
  type PersonId,
  type RoleId,
} from '../lib/data';
import {
  STATUS,
  candidates,
  leaderboard,
  offer,
  type Assignment,
  type LeaderboardFilter,
  type LeaderboardRow,
} from '../lib/logic';
import { CRITERION_IDS, DEFAULT_WEIGHTS } from '../rules/scoring';
import { useStore } from '../lib/store';
import { formatEventDate } from '../shared/lib/formatDate';
import { formatPercent } from '../shared/lib/formatPercent';

const TOP_REASON = 'Top of the leaderboard for this task';
const PICKED_REASON = 'Chosen by the organiser from the leaderboard';

export function Organiser() {
  const { state, event, act } = useStore();
  const info = EVENTS[event];
  const roster = state.rosters[event];
  const applicants = Object.keys(roster.requests).length;
  const open = ROLE_IDS.filter((role) => !roster.assignments[role]);

  const sendSuggested = () =>
    act((draft) => {
      const sent: string[] = [];
      for (const role of ROLE_IDS) {
        if (draft.rosters[event].assignments[role]) continue;
        // Re-ranked on the draft each time, so nobody is offered two shifts.
        const top = candidates(draft, event, role)[0];
        if (!top) continue;
        draft.rosters[event].assignments[role] = offer(draft, event, role, top.person, TOP_REASON);
        sent.push(`${ROLES[role].title} to ${PEOPLE[top.person].name}`);
      }
      return sent.length ? `Offers sent: ${sent.join(', ')}.` : 'No open shift has an eligible applicant yet.';
    });

  /** Offers a shift to someone the organiser picked by hand. */
  const offerTo = (role: RoleId, person: PersonId) =>
    act((draft) => {
      const ranked = candidates(draft, event, role);
      if (draft.rosters[event].assignments[role] || !ranked.some((c) => c.person === person)) {
        return `${PEOPLE[person].name} can no longer be offered ${ROLES[role].title}.`;
      }
      const why = ranked[0]?.person === person ? TOP_REASON : PICKED_REASON;
      const made = offer(draft, event, role, person, why);
      draft.rosters[event].assignments[role] = made;
      return `${ROLES[role].title} offered to ${PEOPLE[person].name} (${made.score}/100 match).`;
    });

  return (
    <>
      <PageHeader
        title="Organiser"
        lead={`${info.name} · ${formatEventDate(info.date)}. Offers follow the leaderboard, and every volunteer can see why they were chosen.`}
      />
      <div className="grid gap-4">
        <Columns>
          <Card
            title="Shift coverage"
            aside={
              <Pill tone={open.length ? 'pending' : 'success'}>
                {ROLE_IDS.length - open.length} of {ROLE_IDS.length} filled
              </Pill>
            }
          >
            <ul className="grid gap-3">
              {ROLE_IDS.map((role) => (
                <ShiftRow key={role} role={role} onOffer={offerTo} />
              ))}
            </ul>
            <Toolbar className="mt-4">
              <Button variant="primary" onClick={sendSuggested} disabled={open.length === 0}>
                Send suggested offers
              </Button>
              <span className="text-sm text-muted">
                {applicants} {applicants === 1 ? 'applicant' : 'applicants'} in the pool
              </span>
            </Toolbar>
          </Card>
          <CriteriaCard />
        </Columns>
        <Leaderboard onOffer={offerTo} />
      </div>
    </>
  );
}

// ---------- Coverage ----------

function ShiftRow({ role, onOffer }: { role: RoleId; onOffer: (role: RoleId, person: PersonId) => void }) {
  const { state, event } = useStore();
  const assignment = state.rosters[event].assignments[role];
  const ranked = candidates(state, event, role);
  const [pick, setPick] = useState<PersonId | null>(null);
  // Fall back to the top candidate when nothing is picked or the pick is no longer available.
  const selected = ranked.find((c) => c.person === pick)?.person ?? ranked[0]?.person;
  const selectId = `offer-${role}`;

  return (
    <li className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{ROLES[role].title}</h3>
        {assignment ? (
          <span className="flex flex-wrap items-center gap-1.5">
            {assignment.late && assignment.status === 'confirmed' && <Pill tone="pending">Running late</Pill>}
            <Pill tone={STATUS[assignment.status].tone}>
              {PEOPLE[assignment.person].name} · {STATUS[assignment.status].label}
            </Pill>
          </span>
        ) : (
          <Pill tone="pending">Open</Pill>
        )}
      </div>

      {!assignment &&
        (selected ? (
          <form
            className="mt-2 flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              onOffer(role, selected);
            }}
          >
            <label htmlFor={selectId} className="sr-only">
              Offer {ROLES[role].title} to
            </label>
            <select
              id={selectId}
              className={`${selectClass} flex-1 basis-48`}
              value={selected}
              onChange={(e) => {
                if (isPerson(e.target.value)) setPick(e.target.value);
              }}
            >
              {ranked.map((c) => (
                <option key={c.person} value={c.person}>
                  {PEOPLE[c.person].name} · {c.total}/100 match
                </option>
              ))}
            </select>
            <Button type="submit">Offer</Button>
          </form>
        ) : (
          <p className="mt-1 text-sm text-muted">No eligible applicants yet. {ROLES[role].requirement}.</p>
        ))}

      {assignment && <p className="mt-1 text-sm text-muted">{assignment.reason}</p>}
      {assignment?.status === 'offered' && (
        <p className="mt-1 text-xs text-muted">Waiting for the volunteer to finish the briefing game.</p>
      )}
      {assignment?.status === 'confirmed' && (
        <p className="mt-1 text-xs text-muted">Confirmed. Waiting for check-in on the day.</p>
      )}
      {assignment?.status === 'checked-in' && <VerifyForm role={role} assignment={assignment} />}
    </li>
  );
}

function VerifyForm({ role, assignment }: { role: RoleId; assignment: Assignment }) {
  const { event, act } = useStore();
  const [onTime, setOnTime] = useState(!assignment.late);
  const [mentored, setMentored] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const flags = { onTime, mentored, feedback };
  const name = PEOPLE[assignment.person].name;

  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    act((draft) => {
      const a = draft.rosters[event].assignments[role];
      if (a?.status !== 'checked-in') return 'This shift can no longer be verified.';
      a.status = 'verified';
      const points = pointsFor(flags);
      draft.records.push({
        person: a.person,
        event,
        eventName: EVENTS[event].name,
        date: formatEventDate(EVENTS[event].date),
        role,
        hours: EVENTS[event].hours,
        points,
        ...flags,
      });
      return `${name}'s ${ROLES[role].title} shift verified: +${points} points added to their Passport.`;
    });
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 grid gap-2">
      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-2 text-xs font-semibold text-muted">Verify {name}'s shift (+20 for completing it)</legend>
        <Option checked={onTime} onChange={(e) => setOnTime(e.target.checked)} label="On time" hint="+10" />
        <Option
          checked={mentored}
          onChange={(e) => setMentored(e.target.checked)}
          label="Helped a newcomer"
          hint="+10"
        />
        <Option
          checked={feedback}
          onChange={(e) => setFeedback(e.target.checked)}
          label="Positive feedback"
          hint="+5"
        />
      </fieldset>
      <Toolbar>
        <Button type="submit" variant="primary">
          Verify shift · +{pointsFor(flags)} points
        </Button>
      </Toolbar>
    </form>
  );
}

// ---------- Criteria ----------

function CriteriaCard() {
  const { state, act } = useStore();
  const total = CRITERION_IDS.reduce((sum, c) => sum + state.weights[c], 0);
  const isDefault = CRITERION_IDS.every((c) => state.weights[c] === DEFAULT_WEIGHTS[c]);

  return (
    <Card
      title="Selection criteria"
      aside={<Pill tone={total === 100 ? 'success' : 'pending'}>Weights total {total}</Pill>}
    >
      <div className="grid gap-4">
        {CRITERION_IDS.map((id) => {
          const c = CRITERIA[id];
          const inputId = `weight-${id}`;
          return (
            <div key={id}>
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor={inputId} className="text-sm font-medium">
                  {c.label}
                </label>
                <output htmlFor={inputId} className="text-sm font-semibold tabular-nums">
                  {state.weights[id]}
                </output>
              </div>
              <input
                id={inputId}
                type="range"
                min={0}
                max={50}
                step={5}
                value={state.weights[id]}
                aria-describedby={`${inputId}-help`}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  act((draft) => {
                    draft.weights[id] = value;
                    return `${c.label} weight set to ${value}. Leaderboard re-ranked.`;
                  });
                }}
                className="mt-1 block w-full cursor-pointer"
              />
              <p id={`${inputId}-help`} className="text-xs text-muted">
                {c.help}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted">
        Scores are normalised by the total, so the leaderboard stays out of 100 whatever the weights add up to.
        Eligibility (lead experience, newcomer places) is a gate, not a score.
      </p>
      <Toolbar className="mt-3">
        <Button
          disabled={isDefault}
          onClick={() =>
            act((draft) => {
              draft.weights = { ...DEFAULT_WEIGHTS };
              return 'Default weights restored. Leaderboard re-ranked.';
            })
          }
        >
          Restore default weights
        </Button>
      </Toolbar>
    </Card>
  );
}

// ---------- Leaderboard ----------

function Leaderboard({ onOffer }: { onOffer: (role: RoleId, person: PersonId) => void }) {
  const { state, event } = useStore();
  const [filter, setFilter] = useState<LeaderboardFilter>('chosen');
  const rows = leaderboard(state, event, filter);

  return (
    <Card
      title="Volunteer leaderboard"
      aside={
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted">Score against</span>
          <select
            className={`${selectClass} w-auto`}
            value={filter}
            onChange={(e) => {
              const value = e.target.value;
              setFilter(isRole(value) ? value : 'chosen');
            }}
          >
            <option value="chosen">Each applicant's chosen task</option>
            {ROLE_IDS.map((role) => (
              <option key={role} value={role}>
                {ROLES[role].title}
              </option>
            ))}
          </select>
        </label>
      }
    >
      {rows.length === 0 ? (
        <p className="text-muted">Nobody has applied for this event yet.</p>
      ) : (
        <ol className="grid gap-3">
          {rows.map((row) => (
            <Row key={row.person} row={row} onOffer={onOffer} />
          ))}
        </ol>
      )}
    </Card>
  );
}

function Row({ row, onOffer }: { row: LeaderboardRow; onOffer: (role: RoleId, person: PersonId) => void }) {
  const who = PEOPLE[row.person];
  const m = row.metrics;
  const facts = [
    `${m.events} ${m.events === 1 ? 'event' : 'events'}`,
    `${m.hours} h`,
    `${m.attended}/${m.committed} attended`,
    `${formatPercent(m.showUp)} show-up`,
    `${formatPercent(m.punctuality)} on time`,
    `${m.released} released`,
    `${m.noShows} ${m.noShows === 1 ? 'no-show' : 'no-shows'}`,
    m.gameAvg === null ? 'no briefing games' : `briefing avg ${m.gameAvg.toFixed(1)}/3`,
    `${who.daysWaiting} days waiting`,
  ];

  return (
    <li className="rounded-lg border border-line p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${
            row.rank === 1 ? 'bg-ink text-mint' : 'bg-accent-soft text-accent'
          }`}
        >
          <span className="sr-only">Rank </span>#{row.rank}
        </span>
        <div className="min-w-40 flex-1">
          <h3 className="font-semibold">{who.name}</h3>
          <p className="text-sm text-muted">
            Chose {ROLES[row.chosen].title} · {row.slots.map((s) => SLOTS[s].label).join(', ')}
          </p>
        </div>
        <p className="text-right leading-none">
          <span className="text-3xl font-semibold tabular-nums">{row.total}</span>
          <span className="text-sm text-muted">/100</span>
          {row.role !== row.chosen && (
            <span className="mt-1 block text-xs text-muted">for {ROLES[row.role].title}</span>
          )}
        </p>
        <div className="flex basis-full justify-start sm:basis-auto sm:justify-end">
          {row.action.kind === 'offer' ? (
            <Button
              variant="primary"
              aria-label={`Offer ${ROLES[row.role].title} to ${who.name}`}
              onClick={() => onOffer(row.role, row.person)}
            >
              Offer {ROLES[row.role].title}
            </Button>
          ) : (
            <Pill tone={row.action.tone}>{row.action.label}</Pill>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted">{facts.join(' · ')}</p>

      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 xl:grid-cols-6">
        {CRITERION_IDS.map((id) => {
          const value = Math.round(row.scores[id] * 100);
          return (
            <li key={id}>
              <div aria-hidden="true" className="flex justify-between gap-2 text-xs">
                <span className="truncate text-muted">{CRITERIA[id].label}</span>
                <span className="font-medium tabular-nums">{value}</span>
              </div>
              <div
                role="img"
                aria-label={`${CRITERIA[id].label}: ${value} out of 100`}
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
