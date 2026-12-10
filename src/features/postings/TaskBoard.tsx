import type { Posting, PostingRole } from '../../api/schemas/posting';
import { Button, Card, Facts, Pill } from '../../components/ui';
import { formatTime } from '../../shared/lib/formatDate';
import { mainShiftHours } from './mainShift';

export function TaskBoard({ posting, onSelect }: { posting: Posting; onSelect: (roleId: string) => void }) {
  return (
    <Card title="Choose a task">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posting.roles.map((role) => (
          <Task key={role.id} posting={posting} role={role} onSelect={onSelect} />
        ))}
      </ul>
    </Card>
  );
}

function Task({
  posting,
  role,
  onSelect,
}: {
  posting: Posting;
  role: PostingRole;
  onSelect: (roleId: string) => void;
}) {
  const action = role.filled ? 'Join waitlist' : 'Select task';

  return (
    <li className="flex flex-col gap-3 rounded-card border border-line p-4">
      <div className="flex items-center justify-between gap-2">
        <Pill tone="accent">{role.group}</Pill>
        <Pill tone={role.filled ? 'pending' : 'success'}>{role.filled ? 'Filled' : 'Open'}</Pill>
      </div>
      <div>
        <h3 className="font-semibold">{role.title}</h3>
        <p className="mt-1 text-sm text-muted">{role.summary}</p>
      </div>
      <Facts
        items={[
          ['Meet', `${formatTime(posting.meetTime)}, ${role.meetingPlace}`],
          ['Main shift', mainShiftHours(posting)],
          ['Skill', role.skill],
          ['Who', role.requirement],
        ]}
      />
      <p className="text-xs text-muted">
        {role.applicantCount === 1 ? '1 volunteer has' : `${role.applicantCount} volunteers have`} chosen this task
      </p>
      <div className="mt-auto">
        {role.ineligibleReason ? (
          <Button disabled className="w-full">
            {role.ineligibleReason}
          </Button>
        ) : (
          <Button
            variant={role.filled ? 'secondary' : 'primary'}
            className="w-full"
            aria-label={`${action}: ${role.title}`}
            onClick={() => {
              onSelect(role.id);
            }}
          >
            {action}
          </Button>
        )}
      </div>
    </li>
  );
}
