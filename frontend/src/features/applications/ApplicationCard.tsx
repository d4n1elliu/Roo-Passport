import type { Application } from '../../api/schemas/participation';
import type { Posting, PostingTask } from '../../api/schemas/posting';
import { Button, Card, Tag, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { isFull } from '../postings';
import { formatTime, formatTimeRange } from '../../shared/lib/formatDate';
import { useWithdraw } from './useApplication';

export function ApplicationCard({
  posting,
  task,
  application,
}: {
  posting: Posting;
  task: PostingTask;
  application: Application;
}) {
  const announce = useAnnounce();
  const withdraw = useWithdraw(posting.id, () => {
    announce(`Application for ${task.title} withdrawn. Choose another task.`);
  });
  const slots = posting.slots.filter((slot) => application.slotIds.includes(slot.id));
  const alsoTasks = posting.tasks.filter((other) => application.alsoTaskIds.includes(other.id));

  return (
    <Card
      title="Your application"
      aside={<Tag tone="pending">{isFull(task) ? 'On the waitlist' : 'In the applicant pool'}</Tag>}
    >
      <h3 className="font-semibold">{task.title}</h3>
      <p className="mt-1 text-sm text-muted">
        Meet at {formatTime(posting.meetTime)}, {task.meetingPlace}. The organiser will send offers soon.
      </p>
      {alsoTasks.length > 0 && (
        <p className="mt-1 text-sm text-muted">
          You would also take: {alsoTasks.map((other) => other.title).join(', ')}.
        </p>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Your availability">
        {slots.map((slot) => (
          <li key={slot.id}>
            <Tag>
              {slot.label} · {formatTimeRange(slot.startTime, slot.endTime)}
            </Tag>
          </li>
        ))}
        <li>
          <Tag tone="success">Briefing acknowledged</Tag>
        </li>
      </ul>
      <Toolbar className="mt-4">
        <Button
          disabled={withdraw.isPending}
          onClick={() => {
            withdraw.mutate(undefined, {
              onError: (error) => {
                announce(error.message);
              },
            });
          }}
        >
          Change task
        </Button>
      </Toolbar>
    </Card>
  );
}
