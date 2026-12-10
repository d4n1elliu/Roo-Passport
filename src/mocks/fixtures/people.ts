export const PERSON_IDS = ['maya', 'alex', 'sam', 'ellie', 'jordan', 'aria'] as const;
export type PersonId = (typeof PERSON_IDS)[number];
export const isPerson = (value: unknown): value is PersonId => PERSON_IDS.some((id) => id === value);

interface Track {
  committed: number;
  attended: number;
  onTime: number;
  released: number;
}

interface Person {
  id: PersonId;
  /** The colours of their pixel character. */
  avatar: string;
  name: string;
  blurb: string;
  daysWaiting: number;
  skills: string[];
  leadExperience: boolean;
  /** Whether they belong to the MLAI community, for postings restricted to its members. */
  mlaiMember: boolean;
  /** Reliability before this demo starts. `attended` matches the person's past records below. */
  track: Track;
  memberNo: string;
}

export const PEOPLE: Record<PersonId, Person> = {
  maya: {
    id: 'maya',
    avatar: 'coral',
    name: 'Maya Patel',
    blurb: 'Newcomer',
    daysWaiting: 28,
    skills: ['Guest welcome'],
    leadExperience: false,
    mlaiMember: true,
    track: { committed: 0, attended: 0, onTime: 0, released: 0 },
    memberNo: '0428',
  },
  alex: {
    id: 'alex',
    avatar: 'teal',
    name: 'Alex Chen',
    blurb: 'Check-in lead',
    daysWaiting: 6,
    skills: ['Team coordination', 'Guest welcome'],
    leadExperience: true,
    mlaiMember: false,
    track: { committed: 5, attended: 5, onTime: 5, released: 0 },
    memberNo: '0107',
  },
  sam: {
    id: 'sam',
    avatar: 'yellow',
    name: 'Sam Nguyen',
    blurb: 'Newcomer',
    daysWaiting: 12,
    skills: ['Guest welcome'],
    leadExperience: false,
    mlaiMember: true,
    track: { committed: 0, attended: 0, onTime: 0, released: 0 },
    memberNo: '0431',
  },
  ellie: {
    id: 'ellie',
    avatar: 'blue',
    name: 'Ellie Martin',
    blurb: 'Returning',
    daysWaiting: 21,
    skills: ['Event operations'],
    leadExperience: false,
    mlaiMember: true,
    track: { committed: 4, attended: 3, onTime: 3, released: 1 },
    memberNo: '0215',
  },
  jordan: {
    id: 'jordan',
    avatar: 'orange',
    name: 'Jordan Lee',
    blurb: 'Returning',
    daysWaiting: 9,
    skills: ['Event operations', 'Guest welcome'],
    leadExperience: false,
    mlaiMember: true,
    track: { committed: 5, attended: 2, onTime: 1, released: 1 },
    memberNo: '0302',
  },
  aria: {
    id: 'aria',
    avatar: 'pink',
    name: 'Aria Wilson',
    blurb: 'Returning',
    daysWaiting: 15,
    skills: ['Event operations'],
    leadExperience: false,
    mlaiMember: true,
    track: { committed: 4, attended: 4, onTime: 3, released: 0 },
    memberNo: '0188',
  },
};
