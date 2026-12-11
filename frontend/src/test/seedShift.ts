import type { ShiftStatus } from '../api/schemas/participation';
import type { PersonId } from '../mocks/fixtures/people';
import type { SeedTaskId } from '../mocks/fixtures/postings';
import { issuePassCode } from '../mocks/passCode';
import { offer } from '../mocks/selection';
import { loadState, saveState } from '../mocks/state';

export const SEED_POSTING_ID = 'ai-night';

/** Saves a roster in which this volunteer holds a shift, at Community AI Night unless told otherwise. */
export function seedShift(
  person: PersonId,
  taskId: SeedTaskId,
  status: ShiftStatus = 'offered',
  postingId: string = SEED_POSTING_ID,
): void {
  const state = loadState();
  const posting = state.postings.find((p) => p.id === postingId);
  const task = posting?.tasks.find((t) => t.id === taskId);
  if (!posting || !task) throw new Error('The seed posting is missing.');

  posting.applications[person] ??= { taskId, alsoTaskIds: [], slotIds: ['main'] };
  posting.shifts.push({
    ...offer(state, posting, task, person, 'Top-ranked applicant'),
    status,
    // A pass is issued when the briefing is done, so every status past the offer has one.
    passCode: status === 'offered' ? null : issuePassCode(),
  });
  saveState(state);
}
