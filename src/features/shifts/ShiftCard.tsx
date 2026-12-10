import type { ReactNode } from 'react';
import type { Shift } from '../../api/schemas/participation';
import { Button, Card, Facts, Pill, Toolbar } from '../../components/ui';
import { SHIFT_STATUS } from './shiftStatus';
import { useShiftActions } from './useShiftActions';

export function ShiftCard({
  postingId,
  shift,
  taskTitle,
  facts,
  briefingLink,
  passLink,
  verifiedLinks,
}: {
  postingId: string;
  shift: Shift;
  taskTitle: string;
  /** Where and when to turn up, as label and value pairs. */
  facts: [label: string, value: ReactNode][];
  briefingLink: ReactNode;
  /** Opens the event pass, once the briefing is done and the pass exists. */
  passLink: ReactNode;
  verifiedLinks: ReactNode;
}) {
  const { release, checkIn, setLate } = useShiftActions(postingId, shift.id, taskTitle);
  const status = SHIFT_STATUS[shift.status];
  const busy = release.isPending || checkIn.isPending || setLate.isPending;

  const releaseButton = (
    <Button
      variant="danger"
      disabled={busy}
      onClick={() => {
        release.mutate();
      }}
    >
      Release my spot
    </Button>
  );

  return (
    <Card title="Your shift" aside={<Pill tone={status.tone}>{status.label}</Pill>}>
      <h3 className="font-semibold">{taskTitle}</h3>
      <div className="mt-2">
        <Facts items={facts} />
      </div>

      <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
        <h4 className="text-xs font-semibold text-muted">Why you were offered this shift</h4>
        <p className="mt-0.5 text-sm">{shift.offerReason}</p>
      </div>

      {shift.late && shift.status === 'confirmed' && (
        <p className="mt-3">
          <Pill tone="pending">Running late: the team has been told</Pill>
        </p>
      )}

      {shift.status === 'offered' && (
        <>
          <p className="mt-4 text-sm text-muted">
            Complete the briefing to confirm your place. It takes about a minute.
          </p>
          <Toolbar className="mt-3">
            {briefingLink}
            {releaseButton}
          </Toolbar>
        </>
      )}

      {shift.status === 'confirmed' && (
        <>
          {shift.briefing && (
            <p className="mt-4 text-sm text-muted">
              Briefing quiz: {shift.briefing.score}/{shift.briefing.outOf} first try.
            </p>
          )}
          <Toolbar className="mt-3">
            {passLink}
            <Button
              disabled={busy}
              onClick={() => {
                checkIn.mutate();
              }}
            >
              Check in
            </Button>
            <Button
              aria-pressed={shift.late}
              disabled={busy}
              onClick={() => {
                setLate.mutate(!shift.late);
              }}
            >
              {shift.late ? 'Running late (undo)' : "I'm running late"}
            </Button>
            {releaseButton}
          </Toolbar>
        </>
      )}

      {shift.status === 'checked-in' && (
        <p className="mt-4 text-sm text-muted">
          You are checked in. Once the organiser verifies the shift, your points land in your Passport.
        </p>
      )}

      {shift.status === 'verified' && (
        <>
          <p className="mt-4 text-sm">
            Shift verified{shift.pointsAwarded === null ? '' : ` · +${shift.pointsAwarded} points`}. It is now part of
            your Passport.
          </p>
          <Toolbar className="mt-3">{verifiedLinks}</Toolbar>
        </>
      )}
    </Card>
  );
}
