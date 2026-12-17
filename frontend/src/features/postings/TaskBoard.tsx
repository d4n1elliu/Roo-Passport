import { motion } from 'motion/react';
import type { Posting, PostingTask } from '../../api/schemas/posting';
import { DROP_IN, FLAT_SHADOW, HOVER_LIFT, STACK } from '../../components/motion';
import { Button, Card, Tag } from '../../components/ui';
import { GATE_TEXT, isFull } from './taskText';

export function TaskBoard({ posting, onSelect }: { posting: Posting; onSelect: (taskId: string) => void }) {
  return (
    <Card title="Choose a task">
      {/* The tasks are dealt out one after another once the card itself has landed. */}
      <motion.ul variants={STACK} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posting.tasks.map((task) => (
          <Task key={task.id} task={task} onSelect={onSelect} />
        ))}
      </motion.ul>
    </Card>
  );
}

function Task({ task, onSelect }: { task: PostingTask; onSelect: (taskId: string) => void }) {
  const full = isFull(task);
  const action = full ? 'Join waitlist' : 'Select task';

  return (
    <motion.li
      variants={DROP_IN}
      className="flex flex-col border border-line bg-white p-5"
      style={{ boxShadow: FLAT_SHADOW }}
      // A task that cannot be chosen stays flat, like its disabled button.
      {...(task.ineligibleReason ? {} : HOVER_LIFT)}
    >
      <div className="flex items-center justify-between gap-2">
        <Tag tone="accent">{task.roleName}</Tag>
        <Tag tone={full ? 'pending' : 'success'}>{full ? 'Filled' : 'Open'}</Tag>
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
    </motion.li>
  );
}
