import type { Posting, PostingTask } from '../../api/schemas/posting';
import { Button, Card, Facts, Pill } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { mainShiftHours } from './mainShift';
import { GATE_TEXT, isFull } from './taskText';

export function TaskBoard({ posting, onSelect }: { posting: Posting; onSelect: (taskId: string) => void }) {
  return (
    <Card title="Choose a task">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posting.tasks.map((task) => (
          <Task key={task.id} posting={posting} task={task} onSelect={onSelect} />
        ))}
      </ul>
    </Card>
  );
}

function Task({
  posting,
  task,
  onSelect,
}: {
  posting: Posting;
  task: PostingTask;
  onSelect: (taskId: string) => void;
}) {
  const full = isFull(task);
  const action = full ? 'Join waitlist' : 'Select task';

  return (
    <li className="flex flex-col rounded-card border border-line p-5">
      <div className="flex items-center justify-between gap-2">
        <Pill tone="accent">{task.roleName}</Pill>
        <Pill tone={full ? 'pending' : 'success'}>{full ? 'Filled' : 'Open'}</Pill>
      </div>
      <h3 className="mt-4 text-base leading-snug font-semibold">{task.title}</h3>
      <p className="mt-1 text-sm text-muted">{task.summary}</p>
      <div className="mt-4 mb-5 border-t border-line pt-4">
        <Facts
          items={[
            ['Meet', `${formatTime(posting.meetTime)}, ${task.meetingPlace}`],
            ['Main shift', mainShiftHours(posting)],
            ['Skill', task.skill],
            ['Who', GATE_TEXT[task.gate]],
            ['Places', `${task.seatsFilled} of ${task.seats} filled · ${task.applicantCount} applied`],
          ]}
        />
      </div>
      <div className="mt-auto">
        {task.ineligibleReason ? (
          <Button disabled className="w-full">
            {task.ineligibleReason}
          </Button>
        ) : (
          <Button
            variant={full ? 'secondary' : 'primary'}
            className="w-full"
            aria-label={`${action}: ${task.title}`}
            onClick={() => {
              onSelect(task.id);
            }}
          >
            {action}
          </Button>
        )}
      </div>
    </li>
  );
}
