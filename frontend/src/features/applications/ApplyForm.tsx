import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { ApplicationInputSchema, type ApplicationInput } from '../../api/schemas/participation';
import type { Posting, PostingTask } from '../../api/schemas/posting';
import { Button, Card, Facts, FieldError, Fieldset, Option, Pill, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { GATE_TEXT, isFull } from '../postings';
import { formatTime, formatTimeRange } from '../../shared/lib/formatDate';
import { useApply } from './useApplication';

export function ApplyForm({
  posting,
  task,
  onDone,
  onBack,
}: {
  posting: Posting;
  task: PostingTask;
  onDone: () => void;
  onBack: () => void;
}) {
  const announce = useAnnounce();
  const apply = useApply(posting.id, () => {
    announce(
      `You ${isFull(task) ? 'joined the waitlist for' : 'chose'} ${task.title} at ${posting.eventName}. You are in the applicant pool.`,
    );
    onDone();
  });
  const briefingErrorId = useId();
  const otherTasks = posting.tasks.filter((other) => other.id !== task.id);
  const meetTime = formatTime(posting.meetTime);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ApplicationInput>({
    resolver: zodResolver(ApplicationInputSchema),
    defaultValues: {
      taskId: task.id,
      alsoTaskIds: [],
      // The main window starts ticked because every task is needed for it.
      slotIds: posting.slots.filter((slot) => slot.isMain).map((slot) => slot.id),
      briefingAcknowledged: false,
    },
  });

  const submit = handleSubmit((input) => {
    apply.mutate(input);
  });

  return (
    <Card title={`Confirm: ${task.title}`} aside={isFull(task) ? <Pill tone="pending">Waitlist</Pill> : undefined}>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-5">
        <div className="grid gap-3 rounded-lg border border-line bg-canvas p-4">
          <h3 className="text-sm font-semibold">Briefing</h3>
          <Facts
            items={[
              ['Meeting point', task.meetingPlace],
              ['Arrive by', meetTime],
            ]}
          />
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {task.duties.map((duty) => (
              <li key={duty}>{duty}</li>
            ))}
          </ul>
          <Option
            label={`I've read the briefing and will arrive by ${meetTime}`}
            aria-invalid={errors.briefingAcknowledged ? true : undefined}
            aria-describedby={errors.briefingAcknowledged ? briefingErrorId : undefined}
            {...register('briefingAcknowledged')}
          />
          {errors.briefingAcknowledged && (
            <FieldError id={briefingErrorId}>{errors.briefingAcknowledged.message}</FieldError>
          )}
        </div>

        {otherTasks.length > 0 && (
          <Fieldset
            legend="Other tasks you would take"
            hint="Optional. Tick any other task you are happy to be offered. You can only choose tasks you are eligible for."
          >
            {otherTasks.map((other) =>
              other.ineligibleReason ? (
                <Option key={other.id} disabled label={other.title} hint={`Not eligible · ${other.ineligibleReason}`} />
              ) : (
                <Option
                  key={other.id}
                  value={other.id}
                  label={other.title}
                  hint={GATE_TEXT[other.gate]}
                  {...register('alsoTaskIds')}
                />
              ),
            )}
          </Fieldset>
        )}

        <Fieldset
          legend="Availability"
          hint="Tick every window you can cover. At least one is required."
          error={errors.slotIds?.message}
        >
          {posting.slots.map((slot) => (
            <Option
              key={slot.id}
              value={slot.id}
              label={slot.label}
              hint={formatTimeRange(slot.startTime, slot.endTime)}
              {...register('slotIds')}
            />
          ))}
        </Fieldset>

        <div role="alert">
          {apply.isError && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{apply.error.message}</p>
          )}
        </div>

        <Toolbar>
          <Button type="submit" variant="primary" disabled={apply.isPending}>
            {apply.isPending ? 'Confirming…' : 'Confirm task'}
          </Button>
          <Button onClick={onBack}>Back to tasks</Button>
        </Toolbar>
      </form>
    </Card>
  );
}
