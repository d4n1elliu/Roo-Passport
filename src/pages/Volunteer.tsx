import { useState } from 'react';
import { PATHS } from '../app/paths';
import { ButtonLink, Card, ErrorMessage, LoadingMessage, PageHeader, Pill } from '../components/ui';
import { ApplicationCard, ApplyForm } from '../features/applications';
import { useUser } from '../features/auth';
import { EventListings } from '../features/events';
import { TrackRecord } from '../features/passport';
import { PostingOverview, TaskBoard, mainShiftHours, useParticipation, usePosting } from '../features/postings';
import { ShiftCard } from '../features/shifts';
import { useStore } from '../lib/store';
import { formatTime } from '../shared/lib/formatDate';

export function Volunteer() {
  const user = useUser();
  const { event: postingId } = useStore();

  return (
    <>
      <PageHeader
        title={`Hi ${user.name.split(' ')[0]}`}
        lead="Pick a task, read the briefing and tell us when you are free. Offers are ranked on open criteria, so everyone gets a fair go."
      />

      <div className="grid gap-4">
        <PostingSection postingId={postingId} />
        <TrackRecord />
        <EventListings />
      </div>
    </>
  );
}

/** The posting and whichever step the volunteer has reached with it: choosing, applied, offered or released. */
function PostingSection({ postingId }: { postingId: string }) {
  const posting = usePosting(postingId);
  const participation = useParticipation(postingId);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  if (posting.isPending || participation.isPending) {
    return (
      <Card title="Your event">
        <LoadingMessage>Loading the event…</LoadingMessage>
      </Card>
    );
  }

  if (posting.isError || participation.isError) {
    const failure = posting.error ?? participation.error;
    return (
      <Card title="Your event">
        <ErrorMessage
          message={`Could not load the event. ${failure?.message ?? ''}`}
          onRetry={() => {
            void posting.refetch();
            void participation.refetch();
          }}
        />
      </Card>
    );
  }

  const { application, shift, released } = participation.data;
  const roleFor = (roleId: string | null | undefined) => posting.data.roles.find((role) => role.id === roleId);
  const shiftRole = roleFor(shift?.roleId);
  const appliedRole = roleFor(application?.roleId);
  const selectedRole = roleFor(selectedRoleId);
  const offeredSlots = posting.data.slots.filter((slot) => application?.slotIds.includes(slot.id));

  return (
    <>
      <PostingOverview posting={posting.data} />

      {shift && shiftRole ? (
        <ShiftCard
          postingId={postingId}
          shift={shift}
          roleTitle={shiftRole.title}
          facts={[
            ['Meet', `${formatTime(posting.data.meetTime)}, ${shiftRole.meetingPlace}`],
            ['Main shift', mainShiftHours(posting.data)],
            ...(offeredSlots.length > 0
              ? ([['You offered', offeredSlots.map((slot) => slot.label).join(', ')]] satisfies [string, string][])
              : []),
          ]}
          briefingLink={
            <ButtonLink variant="primary" to={PATHS.briefing}>
              Play the briefing game
            </ButtonLink>
          }
          verifiedLinks={
            <>
              <ButtonLink variant="primary" to={PATHS.passport}>
                See my Passport
              </ButtonLink>
              <ButtonLink to={PATHS.awards}>See my awards</ButtonLink>
            </>
          }
        />
      ) : released ? (
        <Card title="You released your spot" aside={<Pill tone="danger">Released</Pill>}>
          <p className="text-muted">
            Thanks for letting us know early. Your place at {posting.data.eventName} went to the next eligible volunteer
            on the waitlist. You can still pick a task at another event from the demo event picker.
          </p>
        </Card>
      ) : application && appliedRole ? (
        <ApplicationCard posting={posting.data} role={appliedRole} application={application} />
      ) : selectedRole ? (
        <ApplyForm
          posting={posting.data}
          role={selectedRole}
          onDone={() => {
            setSelectedRoleId(null);
          }}
          onBack={() => {
            setSelectedRoleId(null);
          }}
        />
      ) : (
        <TaskBoard posting={posting.data} onSelect={setSelectedRoleId} />
      )}
    </>
  );
}
