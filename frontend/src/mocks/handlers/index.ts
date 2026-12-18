import { assistantHandlers } from './assistant';
import { demoHandlers } from './demo';
import { eventHandlers } from './events';
import { postingHandlers } from './postings';
import { roleTemplateHandlers } from './roleTemplates';
import { selectionHandlers } from './selection';
import { sessionHandlers } from './session';
import { shiftHandlers } from './shifts';
import { volunteerHandlers } from './volunteers';

export const handlers = [
  ...assistantHandlers,
  ...demoHandlers,
  ...eventHandlers,
  ...postingHandlers,
  ...roleTemplateHandlers,
  ...selectionHandlers,
  ...sessionHandlers,
  ...shiftHandlers,
  ...volunteerHandlers,
];
