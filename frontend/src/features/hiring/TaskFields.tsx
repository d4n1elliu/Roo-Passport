import { useFormContext } from 'react-hook-form';
import { GateSchema, MAX_SEATS } from '../../api/schemas/posting';
import { Button, SelectField, TextAreaField, TextField } from '../../components/ui';
import { GATE_TEXT } from '../postings';
import type { PostingDraft } from './postingDraft';

export function TaskFields({
  roleIndex,
  taskIndex,
  onRemove,
}: {
  roleIndex: number;
  taskIndex: number;
  /** Absent for a role's only task, which cannot be removed. */
  onRemove?: () => void;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<PostingDraft>();
  const path = `roles.${roleIndex}.tasks.${taskIndex}` as const;
  const taskErrors = errors.roles?.[roleIndex]?.tasks?.[taskIndex];
  const number = taskIndex + 1;

  return (
    <fieldset className="grid gap-3 rounded-lg border border-line bg-canvas p-3">
      <legend className="px-1 text-sm font-semibold">Task {number}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Task title" error={taskErrors?.title?.message} {...register(`${path}.title`)} />
        <TextField
          label="People needed"
          type="number"
          min={1}
          max={MAX_SEATS}
          error={taskErrors?.seats?.message}
          {...register(`${path}.seats`, { valueAsNumber: true })}
        />
        <TextField
          label="Summary"
          hint="One line volunteers read before choosing."
          error={taskErrors?.summary?.message}
          {...register(`${path}.summary`)}
        />
        <TextField
          label="Skill"
          hint="The skill this task uses, such as Guest welcome."
          error={taskErrors?.skill?.message}
          {...register(`${path}.skill`)}
        />
        <SelectField label="Who can apply" error={taskErrors?.gate?.message} {...register(`${path}.gate`)}>
          {GateSchema.options.map((gate) => (
            <option key={gate} value={gate}>
              {GATE_TEXT[gate]}
            </option>
          ))}
        </SelectField>
      </div>
      <TextAreaField
        label="Briefing points"
        hint="What the volunteer will do, one point per line. They read this before applying and again before the shift."
        rows={3}
        error={taskErrors?.duties?.message}
        {...register(`${path}.duties`)}
      />
      {onRemove && (
        <div>
          <Button variant="danger" onClick={onRemove}>
            Remove task {number}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
