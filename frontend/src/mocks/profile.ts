import { PASSPORT_CODE_PREFIX } from '../api/schemas/intake';
import { PEOPLE, PERSON_IDS, type PersonId } from './fixtures/people';
import type { MockState } from './state';

/** The name a volunteer chose for their Passport, or the one their account started with. */
export const nameOf = (state: MockState, person: PersonId): string =>
  state.profiles[person]?.name ?? PEOPLE[person].name;

export const avatarOf = (state: MockState, person: PersonId): string =>
  state.profiles[person]?.avatar ?? PEOPLE[person].avatar;

export const passportCodeOf = (person: PersonId): string => `${PASSPORT_CODE_PREFIX}${PEOPLE[person].memberNo}`;

export const personWithPassportCode = (code: string): PersonId | undefined =>
  PERSON_IDS.find((person) => passportCodeOf(person) === code.trim().toUpperCase());
