import { useState } from 'react';
import type { RemovalReason } from '../../api/schemas/participation';
import type { RosterShift } from '../../api/schemas/selection';
import { Button, Toolbar } from '../../components/ui';
import { useRemoveFromShift } from './useSelection';

const TEXT: Record<RemovalReason, { action: string; question: (volunteerName: string) => string; confirm: string }> = {
  'incomplete-briefing': {
    action: 'Release incomplete briefing',
    question: (name) => `Release ${name}'s shift because the briefing is still incomplete?`,
    confirm: 'Release and reopen the shift',
  },
  'no-show': {
    action: 'Mark as no-show',
    question: (name) =>
      `Confirm that ${name} missed this confirmed shift after their expected arrival time. This records a no-show and reopens the shift.`,
    confirm: 'Record no-show and reopen the shift',
  },
};

/**
 * Takes a volunteer off a shift and reopens it. It cannot be undone and a no-show stays on the volunteer's record,
 * so the organiser is asked to confirm first.
 */
export function RemoveFromShift({
  postingId,
  shift,
  reason,
}: {
  postingId: string;
  shift: RosterShift;
  reason: RemovalReason;
}) {
  const remove = useRemoveFromShift(postingId, shift.id);
  const [confirming, setConfirming] = useState(false);
  const text = TEXT[reason];

  if (!confirming) {
    return (
      <Toolbar className="mt-2">
        <Button
          aria-label={`${text.action}: ${shift.volunteerName}`}
          onClick={() => {
            setConfirming(true);
          }}
        >
          {text.action}
        </Button>
      </Toolbar>
    );
  }

  return (
    <div role="group" aria-label={text.action} className="mt-2 rounded-lg border border-line bg-danger-soft p-3">
      <p className="text-sm">{text.question(shift.volunteerName)}</p>
      <Toolbar className="mt-2">
        <Button
          variant="danger"
          disabled={remove.isPending}
          onClick={() => {
            remove.mutate(reason);
          }}
        >
          {text.confirm}
        </Button>
        <Button
          disabled={remove.isPending}
          onClick={() => {
            setConfirming(false);
          }}
        >
          Cancel
        </Button>
      </Toolbar>
    </div>
  );
}
