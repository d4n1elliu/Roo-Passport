import type { Application } from '../../api/schemas/participation';
import type { Posting, PostingRole } from '../../api/schemas/posting';
import { Button, Card, Pill, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { formatTime, formatTimeRange } from '../../shared/lib/formatDate';
import { useWithdraw } from './useApplication';

export function ApplicationCard({
  posting,
  role,
  application,
}: {
  posting: Posting;
  role: PostingRole;
  application: Application;
}) {
  const announce = useAnnounce();
  const withdraw = useWithdraw(posting.id, () => {
    announce(`Application for ${role.title} withdrawn. Choose another task.`);
  });
  const slots = posting.slots.filter((slot) => application.slotIds.includes(slot.id));

  return (
    <Card
      title="Your application"
      aside={<Pill tone="pending">{role.filled ? 'On the waitlist' : 'In the applicant pool'}</Pill>}
    >
      <h3 className="font-semibold">{role.title}</h3>
      <p className="mt-1 text-sm text-muted">
        Meet at {formatTime(posting.meetTime)}, {role.meetingPlace}. The organiser will send offers soon.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Your availability">
        {slots.map((slot) => (
          <li key={slot.id}>
            <Pill>
              {slot.label} · {formatTimeRange(slot.startTime, slot.endTime)}
            </Pill>
          </li>
        ))}
        <li>
          <Pill tone="success">Briefing acknowledged</Pill>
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
