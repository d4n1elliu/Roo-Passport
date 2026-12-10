import { z } from 'zod';
import { get } from './client';
import { EventSchema, type Event } from './schemas/event';

export const EVENTS_PATH = '/events';

export const listEvents = (): Promise<Event[]> => get(EVENTS_PATH, z.array(EventSchema));
