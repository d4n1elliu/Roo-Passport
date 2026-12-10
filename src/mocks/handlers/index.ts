import { eventHandlers } from './events';
import { postingHandlers } from './postings';
import { sessionHandlers } from './session';
import { shiftHandlers } from './shifts';
import { volunteerHandlers } from './volunteers';

export const handlers = [
  ...eventHandlers,
  ...postingHandlers,
  ...sessionHandlers,
  ...shiftHandlers,
  ...volunteerHandlers,
];
