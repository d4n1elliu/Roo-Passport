import { CHECK_IN, FLOOR } from './postings';

interface RelayException {
  /** Something that goes wrong on shift and should be taken to the lead. */
  label: string;
  feedback: string;
}

/** The Skills Relay's "ask the lead" situation for each seed role. */
export const RELAY_EXCEPTIONS: Partial<Record<string, RelayException>> = {
  [CHECK_IN]: {
    label: 'Guest missing from the list',
    feedback: 'Ask the organiser or check-in lead to verify the booking.',
  },
  [FLOOR]: {
    label: 'Walkway blocked',
    feedback: 'Notify the floor lead and keep the route clear if it is safe.',
  },
};

/** Used for a role an organiser created by hand, which has no situation of its own. */
export const GENERIC_EXCEPTION: RelayException = {
  label: 'Something unexpected comes up',
  feedback: 'Ask the organiser or your role lead before acting on your own.',
};
