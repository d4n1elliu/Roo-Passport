import { useState } from 'react';
import type { Roster, RosterRole } from '../../api/schemas/selection';
import { Button, Card, Pill, Toolbar, selectClass } from '../../components/ui';
import { SHIFT_STATUS, VerifyForm } from '../shifts';
import { useOffer, useSuggestedOffers } from './useSelection';

const WAITING_FOR: Partial<Record<keyof typeof SHIFT_STATUS, string>> = {
  offered: 'Waiting for the volunteer to finish the briefing game.',
  confirmed: 'Confirmed. Waiting for check-in on the day.',
};

/** Who holds each role, with the controls to offer the open ones and verify the checked-in ones. */
export function CoverageCard({ roster }: { roster: Roster }) {
  const suggest = useSuggestedOffers(roster.postingId);
  const openCount = roster.roles.filter((role) => !role.shift).length;

  return (
    <Card
      title="Shift coverage"
      aside={
        <Pill tone={openCount ? 'pending' : 'success'}>
          {roster.roles.length - openCount} of {roster.roles.length} filled
        </Pill>
      }
    >
      <ul className="grid gap-3">
        {roster.roles.map((role) => (
          <RoleRow key={role.id} postingId={roster.postingId} role={role} />
        ))}
      </ul>
      <Toolbar className="mt-4">
        <Button
          variant="primary"
          disabled={openCount === 0 || suggest.isPending}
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

function RoleRow({ postingId, role }: { postingId: string; role: RosterRole }) {
  const { shift } = role;

  return (
    <li className="rounded-lg border border-line p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{role.title}</h3>
        {shift ? (
          <span className="flex flex-wrap items-center gap-1.5">
            {shift.late && shift.status === 'confirmed' && <Pill tone="pending">Running late</Pill>}
            <Pill tone={SHIFT_STATUS[shift.status].tone}>
              {shift.volunteerName} · {SHIFT_STATUS[shift.status].label}
            </Pill>
          </span>
        ) : (
          <Pill tone="pending">Open</Pill>
        )}
      </div>

      {shift ? (
        <>
          <p className="mt-1 text-sm text-muted">{shift.offerReason}</p>
          {WAITING_FOR[shift.status] && <p className="mt-1 text-xs text-muted">{WAITING_FOR[shift.status]}</p>}
          {shift.status === 'checked-in' && <VerifyForm postingId={postingId} shift={shift} roleTitle={role.title} />}
        </>
      ) : (
        <OfferForm postingId={postingId} role={role} />
      )}
    </li>
  );
}

function OfferForm({ postingId, role }: { postingId: string; role: RosterRole }) {
  const offer = useOffer(postingId);
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Fall back to the top candidate when nothing is picked or the pick is no longer available.
  const selected = role.candidates.find((candidate) => candidate.volunteerId === pickedId) ?? role.candidates[0];
  const selectId = `offer-${role.id}`;

  if (!selected) return <p className="mt-1 text-sm text-muted">No eligible applicants yet. {role.requirement}.</p>;

  return (
    <form
      className="mt-2 flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        offer.mutate({ roleId: role.id, volunteerId: selected.volunteerId });
      }}
    >
      <label htmlFor={selectId} className="sr-only">
        Offer {role.title} to
      </label>
      <select
        id={selectId}
        className={`${selectClass} flex-1 basis-48`}
        value={selected.volunteerId}
        onChange={(e) => {
          setPickedId(e.target.value);
        }}
      >
        {role.candidates.map((candidate) => (
          <option key={candidate.volunteerId} value={candidate.volunteerId}>
            {candidate.name} · {candidate.total}/100 match
          </option>
        ))}
      </select>
      <Button type="submit" disabled={offer.isPending}>
        Offer
      </Button>
    </form>
  );
}
