import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button, Option, TextField, Toolbar } from '../../components/ui';
import type { RoleTemplate } from '../../api/schemas/posting';
import { emptyTask, type PostingDraft } from './postingDraft';
import { TemplatePicker } from './TemplatePicker';
import { TaskFields } from './TaskFields';

export function RoleFields({
  roleIndex,
  onUseTemplate,
  onRemove,
}: {
  roleIndex: number;
  /** Replaces everything this role holds with the template's name, meeting place and tasks. */
  onUseTemplate: (template: RoleTemplate) => void;
  /** Absent for the posting's only role, which cannot be removed. */
  onRemove?: () => void;
}) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<PostingDraft>();
  const tasks = useFieldArray({ control, name: `roles.${roleIndex}.tasks` });
  const roleErrors = errors.roles?.[roleIndex];
  const number = roleIndex + 1;

  return (
    <fieldset className="grid gap-4 rounded-card border border-line p-4">
      <legend className="px-1 font-semibold">Role {number}</legend>
      <TemplatePicker roleNumber={number} onUse={onUseTemplate} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Role name"
          hint="A group of similar tasks, such as Check-in."
          error={roleErrors?.name?.message}
          {...register(`roles.${roleIndex}.name`)}
        />
        <TextField
          label="Meeting place"
          hint="Where volunteers in this role go when they arrive."
          error={roleErrors?.meetingPlace?.message}
          {...register(`roles.${roleIndex}.meetingPlace`)}
        />
      </div>

      {tasks.fields.map((task, taskIndex) => (
        <TaskFields
          key={task.id}
          roleIndex={roleIndex}
          taskIndex={taskIndex}
          onRemove={
            tasks.fields.length > 1
              ? () => {
                  tasks.remove(taskIndex);
                }
              : undefined
          }
        />
      ))}

      <Option
        label="Save this role as a template"
        hint="Keeps the role and its tasks so you can start a later posting from them. A saved role with the same name is replaced."
        {...register(`roles.${roleIndex}.saveAsTemplate`)}
      />

      <Toolbar>
        <Button
          onClick={() => {
            tasks.append(emptyTask());
          }}
        >
          Add a task to role {number}
        </Button>
        {onRemove && (
          <Button variant="danger" onClick={onRemove}>
            Remove role {number}
          </Button>
        )}
      </Toolbar>
    </fieldset>
  );
}
