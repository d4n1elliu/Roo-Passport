import { demoHandlers } from './demo';
import { eventHandlers } from './events';
import { postingHandlers } from './postings';
import { selectionHandlers } from './selection';
import { sessionHandlers } from './session';
import { shiftHandlers } from './shifts';
import { volunteerHandlers } from './volunteers';

export const handlers = [
  ...demoHandlers,
  ...eventHandlers,
  ...postingHandlers,
  ...selectionHandlers,
  ...sessionHandlers,
  ...shiftHandlers,
  ...volunteerHandlers,
];
