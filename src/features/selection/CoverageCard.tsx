import { useState } from 'react';
import type { Roster, RosterShift, RosterTask } from '../../api/schemas/selection';
import { Button, Card, Pill, Toolbar, selectClass } from '../../components/ui';
import { GATE_TEXT, optionNotes } from '../postings';
import { SHIFT_STATUS, VerifyForm } from '../shifts';
import { RemoveFromShift } from './RemoveFromShift';
import { useLateArrivalDecision, useOffer, useSuggestedOffers } from './useSelection';

const WAITING_FOR: Partial<Record<keyof typeof SHIFT_STATUS, string>> = {
  offered: 'Waiting for the volunteer to finish the briefing.',
  confirmed: 'Confirmed. Waiting for check-in on the day.',
};

export function CoverageCard({ roster }: { roster: Roster }) {
  const suggest = useSuggestedOffers(roster.postingId);
  const seats = roster.tasks.reduce((sum, task) => sum + task.seats, 0);
  const filled = roster.tasks.reduce((sum, task) => sum + task.shifts.length, 0);

  return (
    <Card
      title="Shift coverage"
      aside={
        <Pill tone={filled < seats ? 'pending' : 'success'}>
          {filled} of {seats} filled
        </Pill>
      }
    >
      {optionNotes(roster).map((note) => (
        <p key={note} className="mb-2 text-sm text-muted">
          {note}
        </p>
      ))}
      <ul className="grid gap-3">
        {roster.tasks.map((task) => (
          <TaskRow key={task.id} postingId={roster.postingId} task={task} />
        ))}
      </ul>
      <Toolbar className="mt-4">
        <Button
          variant="primary"
          disabled={filled >= seats || suggest.isPending}
          onClick={() => {
            suggest.mutate();
          }}
        >
          Send suggested offers
        </Button>
        <span className="text-sm text-muted">
          {roster.applicantCount} {roster.applicantCount === 1 ? 'applicant' : 'applicants'} in the pool
        </span>
      </Toolbar>
    </Card>
  );
}

function seatsLabel(seats: number, open: number): string {
  if (open === 0) return seats === 1 ? 'Filled' : `All ${seats} filled`;
  return seats === 1 ? 'Open' : `${open} of ${seats} open`;
}

function TaskRow({ postingId, task }: { postingId: string; task: RosterTask }) {
  const open = task.seats - task.shifts.length;

  return (
    <li className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{task.title}</h3>
        <Pill tone={open > 0 ? 'pending' : 'success'}>{seatsLabel(task.seats, open)}</Pill>
      </div>

      {task.shifts.length > 0 && (
        <ul className="mt-2 grid gap-2">
          {task.shifts.map((shift) => (
            <ShiftRow key={shift.id} postingId={postingId} shift={shift} taskTitle={task.title} />
          ))}
        </ul>
      )}

      {open > 0 && <OfferForm postingId={postingId} task={task} />}
    </li>
  );
}

function ShiftRow({ postingId, shift, taskTitle }: { postingId: string; shift: RosterShift; taskTitle: string }) {
  const status = SHIFT_STATUS[shift.status];
  const arrived = shift.status === 'checked-in' || shift.status === 'verified';

  return (
    <li>
      <Pill tone={status.tone}>
        {shift.volunteerName} · {status.label}
      </Pill>
      {shift.lateArrival === 'waiting' && !arrived && (
        <span className="ml-1.5">
          <Pill tone="pending">Waiting for arrival</Pill>
        </span>
      )}
      {shift.late && shift.lateArrival === null && shift.status === 'confirmed' && (
        <span className="ml-1.5">
          <Pill tone="pending">Running late</Pill>
        </span>
      )}
      <p className="mt-1 text-sm text-muted">{shift.offerReason}</p>
      {shift.lateArrival === 'asked' ? (
        <LateArrivalDecision postingId={postingId} shift={shift} />
      ) : (
        WAITING_FOR[shift.status] && <p className="mt-1 text-xs text-muted">{WAITING_FOR[shift.status]}</p>
      )}
      {shift.status === 'offered' && shift.lateArrival !== 'asked' && (
        <RemoveFromShift postingId={postingId} shift={shift} reason="incomplete-briefing" />
      )}
      {shift.status === 'confirmed' && <RemoveFromShift postingId={postingId} shift={shift} reason="no-show" />}
      {shift.status === 'checked-in' && <VerifyForm postingId={postingId} shift={shift} taskTitle={taskTitle} />}
    </li>
  );
}

function LateArrivalDecision({ postingId, shift }: { postingId: string; shift: RosterShift }) {
  const decide = useLateArrivalDecision(postingId, shift.id);

  return (
    <div className="mt-2 rounded-lg border border-line bg-pending-soft p-3">
      <p className="text-sm">{shift.volunteerName} can only arrive after the briefing.</p>
      <Toolbar className="mt-2">
        <Button
          disabled={decide.isPending}
          onClick={() => {
            decide.mutate('wait');
          }}
        >
          Wait for volunteer
        </Button>
        <Button
          disabled={decide.isPending}
          onClick={() => {
            decide.mutate('replace');
          }}
        >
          Offer to next candidate
        </Button>
      </Toolbar>
    </div>
  );
}

function OfferForm({ postingId, task }: { postingId: string; task: RosterTask }) {
  const offer = useOffer(postingId);
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Fall back to the top candidate when nothing is picked or the pick is no longer available.
  const everyone = [...task.candidates, ...task.invitable];
  const selected = everyone.find((volunteer) => volunteer.volunteerId === pickedId) ?? everyone[0];
  const selectId = `offer-${task.id}`;

  if (!selected) {
    return <p className="mt-1 text-sm text-muted">Nobody is eligible and available yet. {GATE_TEXT[task.gate]}.</p>;
  }

  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        offer.mutate({ taskId: task.id, volunteerId: selected.volunteerId });
      }}
    >
      <label htmlFor={selectId} className="sr-only">
        Offer {task.title} to
      </label>
      <select
        id={selectId}
        className={`${selectClass} flex-1 basis-48`}
        value={selected.volunteerId}
        onChange={(e) => {
          setPickedId(e.target.value);
        }}
      >
        {task.candidates.length > 0 && (
          <optgroup label="Applicants">
            {task.candidates.map((candidate) => (
              <option key={candidate.volunteerId} value={candidate.volunteerId}>
                {candidate.name} · {candidate.total}/100 match
                {candidate.chosen ? '' : ' · task not chosen'}
              </option>
            ))}
          </optgroup>
        )}
        {task.invitable.length > 0 && (
          <optgroup label="Not applied">
            {task.invitable.map((volunteer) => (
              <option key={volunteer.volunteerId} value={volunteer.volunteerId}>
                {volunteer.name} · Direct invite
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <Button type="submit" disabled={offer.isPending}>
        Offer
      </Button>
    </form>
  );
}
