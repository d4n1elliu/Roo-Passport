import type { Posting, PostingTask } from '../../api/schemas/posting';
import { Button, Card, Pill } from '../../components/ui';
import { GATE_TEXT, isFull } from './taskText';

export function TaskBoard({ posting, onSelect }: { posting: Posting; onSelect: (taskId: string) => void }) {
  return (
    <Card title="Choose a task">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posting.tasks.map((task) => (
          <Task key={task.id} task={task} onSelect={onSelect} />
        ))}
      </ul>
    </Card>
  );
}

function Task({ task, onSelect }: { task: PostingTask; onSelect: (taskId: string) => void }) {
  const full = isFull(task);
  const action = full ? 'Join waitlist' : 'Select task';

  return (
    <li className="flex flex-col rounded-card border border-line p-5">
      <div className="flex items-center justify-between gap-2">
        <Pill tone="accent">{task.roleName}</Pill>
        <Pill tone={full ? 'pending' : 'success'}>{full ? 'Filled' : 'Open'}</Pill>
      </div>
      <h3 className="mt-4 text-base leading-snug font-semibold">{task.title}</h3>
      <ul className="mt-1 mb-5 grid gap-1 text-sm text-muted">
        <li>{task.summary}</li>
        <li>Meet at {task.meetingPlace}</li>
        <li>
          {GATE_TEXT[task.gate]} · {task.seatsFilled} of {task.seats} filled
        </li>
      </ul>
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
