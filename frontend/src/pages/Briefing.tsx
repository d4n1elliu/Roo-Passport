import type { Shift } from '../api/schemas/participation';
import { PATHS } from '../app/paths';
import { ButtonLink, Card, ErrorMessage, PageHeader, Pill, Toolbar } from '../components/ui';
import { ShiftBriefing } from '../features/briefing';
import { BriefingHistory, usePassport } from '../features/passport';
import { useParticipation, usePosting, useSelectedPostingId } from '../features/postings';
import { Loadable } from '../shared/Loadable';
import { PageMeta } from '../shared/PageMeta';

export function Briefing() {
  const postingId = useSelectedPostingId();
  const participation = useParticipation(postingId);
  const passport = usePassport();
  const briefings = passport.data?.briefings ?? [];

  return (
    <>
      <PageMeta title="Briefing" description="Play the briefing quiz and Skills Relay to confirm your shift." />
      <PageHeader
        title="Briefing"
        lead="A short quiz on your task, then the skills relay: drag each card to where it belongs. Finishing both confirms your shift."
      />
      <div className="grid gap-4">
        <Loadable query={participation} loading="Loading your shift…" failure="Could not load your shift.">
          {({ shift }) =>
            shift?.status === 'offered' && shift.lateArrival === 'asked' ? (
              <Card title="Waiting for the organiser">
                <p className="text-muted">
                  You said you can only arrive after the briefing. Your briefing opens here once the organiser decides
                  to wait for you.
                </p>
                <Toolbar className="mt-4">
                  <ButtonLink to={PATHS.volunteer}>Back to my shift</ButtonLink>
                </Toolbar>
              </Card>
            ) : shift?.status === 'offered' ? (
              <ShiftBriefing postingId={postingId} shiftId={shift.id} />
            ) : shift ? (
              <BriefingComplete postingId={postingId} taskId={shift.taskId} result={shift.briefing} />
            ) : (
              <Card title="No briefing waiting">
                <p className="text-muted">
                  You have no offer to confirm at this event. Choose a task on the Volunteer page. Once the organiser
                  sends you an offer, your briefing appears here.
                </p>
                <Toolbar className="mt-4">
                  <ButtonLink to={PATHS.volunteer}>Go to Volunteer</ButtonLink>
                </Toolbar>
              </Card>
            )
          }
        </Loadable>

        {passport.isError ? (
          <Card title="Your briefing history">
            <ErrorMessage
              message={`Could not load your briefing history. ${passport.error.message}`}
              onRetry={() => void passport.refetch()}
            />
          </Card>
        ) : (
          briefings.length > 0 && (
            <Card title="Your briefing history">
              <BriefingHistory briefings={briefings} />
            </Card>
          )
        )}
      </div>
    </>
  );
}

function BriefingComplete({
  postingId,
  taskId,
  result,
}: {
  postingId: string;
  taskId: string;
  result: Shift['briefing'];
}) {
  const { data: posting } = usePosting(postingId);
  const task = posting?.tasks.find((r) => r.id === taskId);

  return (
    <Card title="Briefing complete" aside={<Pill tone="success">Shift confirmed</Pill>}>
      <p>
        {result === null ? (
          'You have read the briefing'
        ) : (
          <>
            You got{' '}
            <strong>
              {result.score} of {result.outOf}
            </strong>{' '}
            quiz questions right on the first try
          </>
        )}
        {task && posting ? ` for ${task.title} at ${posting.eventName}` : ''}.
      </p>
      <Toolbar className="mt-4">
        <ButtonLink variant="primary" to={PATHS.volunteer}>
          Back to my shift
        </ButtonLink>
      </Toolbar>
    </Card>
  );
}
