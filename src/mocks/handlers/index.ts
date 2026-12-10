import { eventHandlers } from './events';
import { sessionHandlers } from './session';

export const handlers = [...eventHandlers, ...sessionHandlers];
