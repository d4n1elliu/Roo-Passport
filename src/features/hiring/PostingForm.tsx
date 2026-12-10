import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, FormProvider, useFieldArray, useForm } from 'react-hook-form';
import type { NewPosting, PostingSummary } from '../../api/schemas/posting';
import { Button, Card, Option, Toolbar } from '../../components/ui';
import { CRITERION_IDS } from '../../rules/scoring';
import { WeightSlider } from '../selection';
import { EventFields } from './EventFields';
import { PostingDraftSchema, emptyPosting, emptyRole, roleFromTemplate, type PostingDraft } from './postingDraft';
import { RoleFields } from './RoleFields';
import { useCreatePosting } from './useCreatePosting';

/** Everything an organiser enters to open an event for volunteers: the event, its roles and tasks, and the weights. */
export function PostingForm({ onCreated }: { onCreated: (posting: PostingSummary) => void }) {
  const create = useCreatePosting(onCreated);
  const form = useForm<PostingDraft, unknown, NewPosting>({
    resolver: zodResolver(PostingDraftSchema),
    defaultValues: emptyPosting(),
  });
  const roles = useFieldArray({ control: form.control, name: 'roles' });
  const hasErrors = form.formState.isSubmitted && !form.formState.isValid;

  const submit = form.handleSubmit((input) => {
    create.mutate(input);
  });

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => void submit(e)} className="grid gap-4">
        <Card title="Event">
          <EventFields />
        </Card>

        <Card title="Roles and tasks">
          <p className="-mt-2 mb-4 text-sm text-muted">
            A role groups similar tasks. Volunteers apply for one task, and each task says how many people it needs.
          </p>
          <div className="grid gap-4">
            {roles.fields.map((role, roleIndex) => (
              <RoleFields
                key={role.id}
                roleIndex={roleIndex}
                onUseTemplate={(template) => {
                  roles.update(roleIndex, roleFromTemplate(template));
                }}
                onRemove={
                  roles.fields.length > 1
                    ? () => {
                        roles.remove(roleIndex);
                      }
                    : undefined
                }
              />
            ))}
          </div>
          <Toolbar className="mt-4">
            <Button
              onClick={() => {
                roles.append(emptyRole());
              }}
            >
              Add a role
            </Button>
          </Toolbar>
        </Card>

        <Card title="Who gets places">
          <div className="grid gap-2">
            <Option
              label="Prioritise first-time volunteers"
              hint="Applicants with no verified shift yet are ranked ahead of everyone else. Among themselves they are ranked by score."
              {...form.register('prioritiseFirstTimers')}
            />
            <Option
              label="MLAI community members only"
              hint="Volunteers who are not members see the tasks but cannot apply."
              {...form.register('mlaiMembersOnly')}
            />
          </div>
        </Card>

        <Card title="Selection criteria">
          <p className="-mt-2 mb-4 text-sm text-muted">
            How much each criterion counts when applicants are ranked. You can change these later on the Organiser page.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {CRITERION_IDS.map((id) => (
              <Controller
                key={id}
                control={form.control}
                name={`weights.${id}`}
                render={({ field }) => <WeightSlider criterion={id} value={field.value} onChange={field.onChange} />}
              />
            ))}
          </div>
        </Card>

        <div role="alert">
          {create.isError && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{create.error.message}</p>
          )}
          {hasErrors && (
            <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              Some fields need attention. Each one is marked above.
            </p>
          )}
        </div>

        <Toolbar>
          <Button type="submit" variant="primary" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create posting'}
          </Button>
        </Toolbar>
      </form>
    </FormProvider>
  );
}
