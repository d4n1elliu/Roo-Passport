import type { DemoAccount, User } from '../../api/schemas/session';

/** One password for every demo account. These people are fictional and the accounts exist only in the mock. */
const DEMO_PASSWORD = 'volunteer-passport-demo';

export interface Account extends DemoAccount {
  id: User['id'];
}

/** Volunteer ids match the people in the saved demo roster, so each account sees its own applications. */
export const ACCOUNTS: Account[] = [
  {
    id: 'maya',
    name: 'Maya Patel',
    role: 'volunteer',
    description: 'First-time volunteer with no shifts yet',
    email: 'maya@example.org',
    password: DEMO_PASSWORD,
  },
  {
    id: 'alex',
    name: 'Alex Chen',
    role: 'volunteer',
    description: 'Experienced check-in lead with five verified shifts',
    email: 'alex@example.org',
    password: DEMO_PASSWORD,
  },
  {
    id: 'priya',
    name: 'Priya Nair',
    role: 'organiser',
    description: 'Runs the events: sends offers and verifies shifts',
    email: 'priya@example.org',
    password: DEMO_PASSWORD,
  },
];
