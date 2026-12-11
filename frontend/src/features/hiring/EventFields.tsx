import { useFormContext } from 'react-hook-form';
import type { PostingDraft } from './postingDraft';
import { TextField } from '../../components/ui';

/** An empty time input means "not needed", which the schema expects as a missing value, not an empty string. */
const emptyAsMissing = (value: string): string | undefined => (value === '' ? undefined : value);

export function EventFields() {
  const {
    register,
    formState: { errors },
  } = useFormContext<PostingDraft>();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Event name" error={errors.eventName?.message} {...register('eventName')} />
      <TextField label="Hosted by" error={errors.host?.message} {...register('host')} />
      <TextField label="Date" type="date" error={errors.date?.message} {...register('date')} />
      <TextField label="Volunteers arrive by" type="time" error={errors.meetTime?.message} {...register('meetTime')} />
      <TextField label="Event starts" type="time" error={errors.startTime?.message} {...register('startTime')} />
      <TextField label="Event ends" type="time" error={errors.endTime?.message} {...register('endTime')} />
      <TextField
        label="Setup starts (optional)"
        hint="Fill this in if volunteers can help set up before the event."
        type="time"
        error={errors.setupStartTime?.message}
        {...register('setupStartTime', { setValueAs: emptyAsMissing })}
      />
      <TextField
        label="Pack-down ends (optional)"
        hint="Fill this in if volunteers can help pack down afterwards."
        type="time"
        error={errors.packdownEndTime?.message}
        {...register('packdownEndTime', { setValueAs: emptyAsMissing })}
      />
    </div>
  );
}
