import { useState, type SubmitEvent } from 'react';
import { Button, ButtonLink, Card, Facts, Fieldset, Metric, Option, PageHeader, Pill, Toolbar } from '../components/ui';
import {
  EVENTS,
  PEOPLE,
  ROLE_IDS,
  ROLES,
  SLOT_IDS,
  SLOTS,
  meetingPlace,
  type EventInfo,
  type RoleId,
  type SlotId,
  type TaskRequest,
} from '../lib/data';
import {
  STATUS,
  assignmentOf,
  candidates,
  ineligibleReason,
  metrics,
  offer,
  percent,
  type Assignment,
} from '../lib/logic';
import { EventListings } from '../features/events';
import { PATHS } from '../app/paths';
import { useStore } from '../lib/store';
import { useVolunteerId } from '../lib/useVolunteerId';

export function Volunteer() {
  const { state, event } = useStore();
  const person = useVolunteerId();
  const [selecting, setSelecting] = useState<RoleId | null>(null);

  const info = EVENTS[event];
  const roster = state.rosters[event];
  const request = roster.requests[person];
  const mine = assignmentOf(state, event, person);
  const released = roster.released.includes(person);
  const m = metrics(state, person);

  return (
    <>
      <PageHeader
        title={`Hi ${PEOPLE[person].name.split(' ')[0]}`}
        lead="Pick a task, read the briefing and tell us when you are free. Offers are ranked on open criteria, so everyone gets a fair go."
      />

      <div className="grid gap-4">
        <EventCard info={info} />

        {mine ? (
          <ShiftCard role={mine.role} assignment={mine.assignment} info={info} />
        ) : released ? (
          <Card title="You released your spot" aside={<Pill tone="danger">Released</Pill>}>
            <p className="text-muted">
              Thanks for letting us know early. Your place at {info.name} went to the next eligible volunteer on the
              waitlist. You can still pick a task at another event from the demo event picker.
            </p>
          </Card>
        ) : request ? (
          <ApplicationCard request={request} info={info} />
        ) : selecting ? (
          <ConfirmTask role={selecting} info={info} onBack={() => setSelecting(null)} />
        ) : (
          <TaskBoard info={info} onSelect={setSelecting} />
        )}

        <Card title="Your track record">
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Events done" value={m.events} />
            <Metric
              label="Show-up rate"
              value={percent(m.showUp)}
              hint={m.showUp === null ? 'No history yet' : undefined}
            />
            <Metric
              label="On-time rate"
              value={percent(m.punctuality)}
              hint={m.punctuality === null ? 'No history yet' : undefined}
            />
          </div>
        </Card>

        <EventListings />
      </div>
    </>
  );
}

function EventCard({ info }: { info: EventInfo }) {
  return (
    <Card
      title={info.name}
      aside={info.listingUrl ? <Pill tone="pending">Demo roster</Pill> : <Pill tone="accent">MLAI event</Pill>}
    >
      <Facts
        items={[
          ['When', info.date],
          ['Volunteers meet', `${info.meetTime} · about ${info.hours} hours`],
          ['Hosted by', info.host],
        ]}
      />
      {info.listingUrl && (
        <p className="mt-3 text-xs text-muted">
          This is a real Sydney event, but the roster, times and roles here are made up for the demo and are not
          affiliated with the organisers.{' '}
          <a className="font-medium text-accent underline" href={info.listingUrl} target="_blank" rel="noreferrer">
            Official listing (opens in a new tab)
          </a>
        </p>
      )}
    </Card>
  );
}

function TaskBoard({ info, onSelect }: { info: EventInfo; onSelect: (role: RoleId) => void }) {
  const { state, event } = useStore();
  const person = useVolunteerId();
  const roster = state.rosters[event];

  return (
    <Card title="Choose a task">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ROLE_IDS.map((id) => {
          const role = ROLES[id];
          const filled = roster.assignments[id] !== undefined;
          const blocked = ineligibleReason(state, person, id);
          const chosenBy = Object.values(roster.requests).filter((r) => r.role === id).length;
          return (
            <li key={id} className="flex flex-col gap-3 rounded-card border border-line p-4">
              <div className="flex items-center justify-between gap-2">
                <Pill tone="accent">{role.group}</Pill>
                <Pill tone={filled ? 'pending' : 'success'}>{filled ? 'Filled' : 'Open'}</Pill>
              </div>
              <div>
                <h3 className="font-semibold">{role.title}</h3>
                <p className="mt-1 text-sm text-muted">{role.summary}</p>
              </div>
              <Facts
                items={[
                  ['Meet', `${info.meetTime}, ${meetingPlace(info, role)}`],
                  ['Main shift', info.slots.main],
                  ['Skill', role.skill],
                  ['Who', role.requirement],
                ]}
              />
              <p className="text-xs text-muted">
                {chosenBy === 1 ? '1 volunteer has' : `${chosenBy} volunteers have`} chosen this task
              </p>
              <div className="mt-auto">
                {blocked ? (
                  <Button disabled className="w-full">
                    {blocked}
                  </Button>
                ) : (
                  <Button
                    variant={filled ? 'secondary' : 'primary'}
                    className="w-full"
                    aria-label={`${filled ? 'Join waitlist' : 'Select task'}: ${role.title}`}
                    onClick={() => onSelect(id)}
                  >
                    {filled ? 'Join waitlist' : 'Select task'}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ConfirmTask({ role: roleId, info, onBack }: { role: RoleId; info: EventInfo; onBack: () => void }) {
  const { state, event, act } = useStore();
  const person = useVolunteerId();
  const role = ROLES[roleId];
  const filled = state.rosters[event].assignments[roleId] !== undefined;

  const [ack, setAck] = useState(false);
  const [slots, setSlots] = useState<SlotId[]>(['main']);
  const [error, setError] = useState('');

  const toggle = (slot: SlotId) =>
    setSlots((current) => (current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot]));

  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!ack) {
      setError('Tick the briefing box to confirm you have read it.');
      return;
    }
    if (slots.length === 0) {
      setError('Choose at least one time you are available.');
      return;
    }
    const request: TaskRequest = { role: roleId, slots: SLOT_IDS.filter((s) => slots.includes(s)), briefingAck: true };
    act((draft) => {
      draft.rosters[event].requests[person] = request;
      return `${PEOPLE[person].name} ${filled ? 'joined the waitlist for' : 'chose'} ${role.title} at ${info.name}. You are in the applicant pool.`;
    });
  };

  return (
    <Card title={`Confirm: ${role.title}`} aside={filled ? <Pill tone="pending">Waitlist</Pill> : undefined}>
      <form onSubmit={onSubmit} className="grid gap-5">
        <div className="grid gap-3 rounded-lg border border-line bg-canvas p-4">
          <h3 className="text-sm font-semibold">Briefing</h3>
          <Facts
            items={[
              ['Meeting point', meetingPlace(info, role)],
              ['Arrive by', info.meetTime],
            ]}
          />
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {role.duties.map((duty) => (
              <li key={duty}>{duty}</li>
            ))}
          </ul>
          <Option
            required
            checked={ack}
            onChange={(e) => {
              setAck(e.target.checked);
              setError('');
            }}
            label={`I've read the briefing and will arrive by ${info.meetTime}`}
          />
        </div>

        <Fieldset legend="Availability" hint="Tick every window you can cover. At least one is required.">
          {SLOT_IDS.map((slot) => (
            <Option
              key={slot}
              checked={slots.includes(slot)}
              onChange={() => {
                toggle(slot);
                setError('');
              }}
              label={SLOTS[slot].label}
              hint={info.slots[slot]}
            />
          ))}
        </Fieldset>

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <Toolbar>
          <Button type="submit" variant="primary">
            Confirm task
          </Button>
          <Button onClick={onBack}>Back to tasks</Button>
        </Toolbar>
      </form>
    </Card>
  );
}

function ApplicationCard({ request, info }: { request: TaskRequest; info: EventInfo }) {
  const { state, event, act } = useStore();
  const person = useVolunteerId();
  const role = ROLES[request.role];
  const filled = state.rosters[event].assignments[request.role] !== undefined;

  return (
    <Card
      title="Your application"
      aside={<Pill tone="pending">{filled ? 'On the waitlist' : 'In the applicant pool'}</Pill>}
    >
      <h3 className="font-semibold">{role.title}</h3>
      <p className="mt-1 text-sm text-muted">
        Meet at {info.meetTime}, {meetingPlace(info, role)}. The organiser will send offers soon.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Your availability">
        {request.slots.map((slot) => (
          <li key={slot}>
            <Pill>
              {SLOTS[slot].label} · {info.slots[slot]}
            </Pill>
          </li>
        ))}
        <li>
          <Pill tone="success">Briefing acknowledged</Pill>
        </li>
      </ul>
      <Toolbar className="mt-4">
        <Button
          onClick={() =>
            act((draft) => {
              delete draft.rosters[event].requests[person];
              return `Application for ${role.title} withdrawn. Choose another task.`;
            })
          }
        >
          Change task
        </Button>
      </Toolbar>
    </Card>
  );
}

function ShiftCard({ role: roleId, assignment, info }: { role: RoleId; assignment: Assignment; info: EventInfo }) {
  const { state, event, act } = useStore();
  const person = useVolunteerId();
  const role = ROLES[roleId];
  const name = PEOPLE[person].name;
  const status = STATUS[assignment.status];
  const request = state.rosters[event].requests[person];
  const record = state.records.find((r) => r.person === person && r.event === event);
  const game = state.games.find((g) => g.person === person && g.event === event);

  const release = () =>
    act((draft) => {
      const roster = draft.rosters[event];
      delete roster.assignments[roleId];
      roster.released.push(person);
      // Ranked after the release is recorded, so the leaver is out of the pool.
      const next = candidates(draft, event, roleId)[0];
      if (!next) return `${name} released ${role.title}. Nobody eligible is waiting, so the shift is open again.`;
      roster.assignments[roleId] = offer(draft, event, roleId, next.person, 'Next on the waitlist after a release');
      return `${name} released ${role.title}. ${PEOPLE[next.person].name} was offered the place automatically.`;
    });

  const setStatus = (next: Assignment['status'], message: string) =>
    act((draft) => {
      const a = draft.rosters[event].assignments[roleId];
      if (a) a.status = next;
      return message;
    });

  return (
    <Card title="Your shift" aside={<Pill tone={status.tone}>{status.label}</Pill>}>
      <h3 className="font-semibold">{role.title}</h3>
      <div className="mt-2">
        <Facts
          items={[
            ['Meet', `${info.meetTime}, ${meetingPlace(info, role)}`],
            ['Main shift', info.slots.main],
            ...(request
              ? ([['You offered', request.slots.map((s) => SLOTS[s].label).join(', ')]] satisfies [string, string][])
              : []),
          ]}
        />
      </div>

      <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
        <h4 className="text-xs font-semibold text-muted">Why you were offered this shift</h4>
        <p className="mt-0.5 text-sm">{assignment.reason}</p>
      </div>

      {assignment.late && assignment.status === 'confirmed' && (
        <p className="mt-3">
          <Pill tone="pending">Running late: the team has been told</Pill>
        </p>
      )}

      {assignment.status === 'offered' && (
        <>
          <p className="mt-4 text-sm text-muted">
            Play the three-question briefing game to confirm your place. It takes about a minute.
          </p>
          <Toolbar className="mt-3">
            <ButtonLink variant="primary" to={PATHS.briefing}>
              Play the briefing game
            </ButtonLink>
            <Button variant="danger" onClick={release}>
              Release my spot
            </Button>
          </Toolbar>
        </>
      )}

      {assignment.status === 'confirmed' && (
        <>
          {game && <p className="mt-4 text-sm text-muted">Briefing score: {game.score}/3 first try.</p>}
          <Toolbar className="mt-3">
            <Button variant="primary" onClick={() => setStatus('checked-in', `${name} checked in for ${role.title}.`)}>
              Check in
            </Button>
            <Button
              aria-pressed={assignment.late}
              onClick={() =>
                act((draft) => {
                  const a = draft.rosters[event].assignments[roleId];
                  if (a) a.late = !a.late;
                  return a?.late
                    ? `${name} flagged running late. The organiser can see it.`
                    : `${name} is back on time.`;
                })
              }
            >
              {assignment.late ? 'Running late (undo)' : "I'm running late"}
            </Button>
            <Button variant="danger" onClick={release}>
              Release my spot
            </Button>
          </Toolbar>
        </>
      )}

      {assignment.status === 'checked-in' && (
        <p className="mt-4 text-sm text-muted">
          You are checked in. Once the organiser verifies the shift, your points land in your Passport.
        </p>
      )}

      {assignment.status === 'verified' && (
        <>
          <p className="mt-4 text-sm">
            Shift verified{record ? ` · +${record.points} points` : ''}. It is now part of your Passport.
          </p>
          <Toolbar className="mt-3">
            <ButtonLink variant="primary" to={PATHS.passport}>
              See my Passport
            </ButtonLink>
            <ButtonLink to={PATHS.awards}>See my awards</ButtonLink>
          </Toolbar>
        </>
      )}
    </Card>
  );
}
