import { PATHS } from '../app/paths';
import { ButtonLink, Card, PageHeader, Pill, Toolbar } from '../components/ui';
import { BriefingGame } from '../features/briefing';
import { BriefingHistory, usePassport } from '../features/passport';
import { useParticipation, usePosting, useSelectedPostingId } from '../features/postings';
import { Loadable } from '../shared/Loadable';

export function Game() {
  const postingId = useSelectedPostingId();
  const participation = useParticipation(postingId);
  const passport = usePassport();
  const briefings = passport.data?.briefings ?? [];

  return (
    <>
      <PageHeader
        title="Briefing game"
        lead="Three quick scenarios for your role. Get one wrong and you get coaching and another go. Finishing confirms your shift."
      />
      <div className="grid gap-4">
        <Loadable query={participation} loading="Loading your shift…" failure="Could not load your shift.">
          {({ shift }) =>
            shift?.status === 'offered' ? (
              <BriefingGame postingId={postingId} shiftId={shift.id} />
            ) : shift && shift.briefingScore !== null ? (
              <BriefingComplete postingId={postingId} roleId={shift.roleId} score={shift.briefingScore} />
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

        {briefings.length > 0 && (
          <Card title="Your briefing history">
            <BriefingHistory briefings={briefings} />
          </Card>
        )}
      </div>
    </>
  );
}

function BriefingComplete({ postingId, roleId, score }: { postingId: string; roleId: string; score: number }) {
  const { data: posting } = usePosting(postingId);
  const role = posting?.roles.find((r) => r.id === roleId);

  return (
    <Card title="Briefing complete" aside={<Pill tone="success">Shift confirmed</Pill>}>
      <p>
        You got <strong>{score}</strong> {score === 1 ? 'scenario' : 'scenarios'} right on the first try
        {role && posting ? ` for ${role.title} at ${posting.eventName}` : ''}.
      </p>
      <Toolbar className="mt-4">
        <ButtonLink variant="primary" to={PATHS.volunteer}>
          Back to my shift
        </ButtonLink>
      </Toolbar>
    </Card>
  );
}
