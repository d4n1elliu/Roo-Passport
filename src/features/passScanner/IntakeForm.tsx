import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { IntakeInputSchema, type IntakeInput, type IntakePreview } from '../../api/schemas/intake';
import { Button, Card, Fieldset, Option, Toolbar } from '../../components/ui';
import { RELIABILITY_LABEL } from '../passport';
import { useAddScannedApplicant } from './useIntake';

/** The scanned volunteer's profile, and the choices the organiser confirms with them before adding them. */
export function IntakeForm({
  postingId,
  eventName,
  preview,
  onClose,
}: {
  postingId: string;
  eventName: string;
  preview: IntakePreview;
  onClose: () => void;
}) {
  const add = useAddScannedApplicant(postingId, onClose);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IntakeInput>({
    resolver: zodResolver(IntakeInputSchema),
    defaultValues: {
      passportCode: preview.passportCode,
      taskIds: [],
      slotIds: preview.slots.filter((slot) => slot.isMain).map((slot) => slot.id),
    },
  });

  const submit = handleSubmit((input) => {
    add.mutate(input);
  });

  return (
    <Card title={preview.name}>
      <p className="text-muted">
        {preview.returning ? 'Returning volunteer' : 'Newcomer'} · Reliability: {RELIABILITY_LABEL[preview.reliability]}
      </p>
      <form noValidate onSubmit={(e) => void submit(e)} className="mt-4 grid gap-5">
        <Fieldset
          legend="Tasks they would take"
          hint={`Confirm which tasks the volunteer wants for ${eventName}. The first in the list is recorded as their first choice.`}
          error={errors.taskIds?.message}
        >
          {preview.tasks.map((task) =>
            task.ineligibleReason ? (
              <Option key={task.id} disabled label={task.title} hint={`Not eligible · ${task.ineligibleReason}`} />
            ) : (
              <Option key={task.id} value={task.id} label={task.title} {...register('taskIds')} />
            ),
          )}
        </Fieldset>

        <Fieldset legend="Availability" error={errors.slotIds?.message}>
          {preview.slots.map((slot) => (
            <Option key={slot.id} value={slot.id} label={slot.label} {...register('slotIds')} />
          ))}
        </Fieldset>

        <div role="alert">
          {add.isError && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{add.error.message}</p>
          )}
        </div>

        <Toolbar>
          <Button type="submit" variant="primary" disabled={add.isPending}>
            {add.isPending ? 'Adding…' : 'Confirm and add applicant'}
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Toolbar>
      </form>
    </Card>
  );
}
