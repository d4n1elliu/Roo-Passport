import { z } from 'zod';
import { NewPostingSchema, type NewPosting, type NewTask } from '../../api/schemas/posting';
import { DEFAULT_WEIGHTS } from '../../rules/scoring';

/** A task as the form holds it: the briefing points are one block of text, a point per line. */
type TaskDraft = Omit<NewTask, 'duties'> & { duties: string };
type RoleDraft = Omit<NewPosting['roles'][number], 'tasks'> & { tasks: TaskDraft[] };

/** A posting as the form holds it while the organiser is still typing. */
export type PostingDraft = Omit<NewPosting, 'roles'> & { roles: RoleDraft[] };

const linesOf = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

/** Checks a draft against the same rules the API applies, and gives back what the API takes. */
export const PostingDraftSchema = z
  .custom<PostingDraft>()
  .transform((draft) => ({
    ...draft,
    roles: draft.roles.map((role) => ({
      ...role,
      tasks: role.tasks.map((task) => ({ ...task, duties: linesOf(task.duties) })),
    })),
  }))
  .pipe(NewPostingSchema);

export const emptyTask = (): TaskDraft => ({ title: '', summary: '', skill: '', gate: 'open', seats: 1, duties: '' });

export const emptyRole = (): RoleDraft => ({ name: '', meetingPlace: '', tasks: [emptyTask()] });

/** A blank posting with one role and one task, so the form opens ready to fill in. */
export const emptyPosting = (): PostingDraft => ({
  eventName: '',
  host: '',
  date: '',
  meetTime: '',
  startTime: '',
  endTime: '',
  roles: [emptyRole()],
  weights: { ...DEFAULT_WEIGHTS },
});
