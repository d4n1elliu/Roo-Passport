import { useState } from 'react';
import { PATHS } from '../app/paths';
import { ButtonLink, Card, ErrorMessage, LoadingMessage, PageHeader, Pill } from '../components/ui';
import { ApplicationCard, ApplyForm } from '../features/applications';
import { useUser } from '../features/auth';
import { EventListings } from '../features/events';
import { TrackRecord } from '../features/passport';
import {
  PostingOverview,
  TaskBoard,
  mainShiftHours,
  useParticipation,
  usePosting,
  useSelectedPostingId,
} from '../features/postings';
import { ShiftCard } from '../features/shifts';
import { formatTime } from '../shared/lib/formatDate';
import { PageMeta } from '../shared/PageMeta';

export function Volunteer() {
  const user = useUser();
  const postingId = useSelectedPostingId();

  return (
    <>
      <PageMeta
        title="Volunteer"
        description="Choose a task at a community event, follow your shift and see your track record."
      />
      <PageHeader title={`Hi ${user.name.split(' ')[0]}`} lead="Pick a task and tell us when you are free." />

      <div className="grid gap-4">
        <PostingSection postingId={postingId} />
        <TrackRecord />
        <EventListings />
      </div>
    </>
  );
}

/** The posting and whichever step the volunteer has reached with it: choosing, applied, offered, released or no-show. */
function PostingSection({ postingId }: { postingId: string }) {
  const posting = usePosting(postingId);
  const participation = useParticipation(postingId);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  if (posting.isPending || participation.isPending) {
    return (
      // Tall enough to keep the cards below off screen, so they do not jump when the event arrives.
      <Card title="Your event" className="min-h-[70vh]">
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

  const { application, shift, released, noShow } = participation.data;
  const taskFor = (taskId: string | null | undefined) => posting.data.tasks.find((task) => task.id === taskId);
  const shiftTask = taskFor(shift?.taskId);
  const appliedTask = taskFor(application?.taskId);
  const selectedTask = taskFor(selectedTaskId);
  const offeredSlots = posting.data.slots.filter((slot) => application?.slotIds.includes(slot.id));

  return (
    <>
      <PostingOverview posting={posting.data} />

      {shift && shiftTask ? (
        <ShiftCard
          postingId={postingId}
          shift={shift}
          taskTitle={shiftTask.title}
          facts={[
            ['Meet', `${formatTime(posting.data.meetTime)}, ${shiftTask.meetingPlace}`],
            ['Main shift', mainShiftHours(posting.data)],
            ...(offeredSlots.length > 0
              ? ([['You offered', offeredSlots.map((slot) => slot.label).join(', ')]] satisfies [string, string][])
              : []),
          ]}
          briefingLink={
            <ButtonLink variant="primary" to={PATHS.briefing}>
              Accept and start the briefing
            </ButtonLink>
          }
          passLink={
            <ButtonLink variant="primary" to={PATHS.passport}>
              Open event pass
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
      ) : noShow ? (
        <Card title="No-show recorded" aside={<Pill tone="danger">No-show</Pill>}>
          <p className="text-muted">
            The organiser marked your confirmed shift at {posting.data.eventName} as missed, and the place was reopened.
            It counts towards your track record. Your existing points and badges stay with you.
          </p>
        </Card>
      ) : released ? (
        <Card title="You released your spot" aside={<Pill tone="danger">Released</Pill>}>
          <p className="text-muted">
            Thanks for letting us know early. Your place at {posting.data.eventName} went to the next eligible volunteer
            on the waitlist. You can still pick a task at another event from the demo event picker.
          </p>
        </Card>
      ) : application && appliedTask ? (
        <ApplicationCard posting={posting.data} task={appliedTask} application={application} />
      ) : selectedTask ? (
        <ApplyForm
          posting={posting.data}
          task={selectedTask}
          onDone={() => {
            setSelectedTaskId(null);
          }}
          onBack={() => {
            setSelectedTaskId(null);
          }}
        />
      ) : (
        <TaskBoard posting={posting.data} onSelect={setSelectedTaskId} />
      )}
    </>
  );
}
