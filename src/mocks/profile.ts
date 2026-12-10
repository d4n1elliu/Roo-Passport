import { PEOPLE, type PersonId } from './fixtures/people';
import type { MockState } from './state';

/** The name a volunteer chose for their Passport, or the one their account started with. */
export const nameOf = (state: MockState, person: PersonId): string =>
  state.profiles[person]?.name ?? PEOPLE[person].name;

export const avatarOf = (state: MockState, person: PersonId): string =>
  state.profiles[person]?.avatar ?? PEOPLE[person].avatar;
