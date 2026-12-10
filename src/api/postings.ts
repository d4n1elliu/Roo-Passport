import { del, get, post } from './client';
import {
  ApplicationSchema,
  ParticipationSchema,
  type Application,
  type ApplicationInput,
  type Participation,
} from './schemas/participation';
import { PostingSchema, type Posting } from './schemas/posting';

export const postingPath = (postingId: string): string => `/postings/${postingId}`;
export const participationPath = (postingId: string): string => `${postingPath(postingId)}/participation`;
export const applicationsPath = (postingId: string): string => `${postingPath(postingId)}/applications`;
export const myApplicationPath = (postingId: string): string => `${applicationsPath(postingId)}/mine`;

export const getPosting = (postingId: string): Promise<Posting> => get(postingPath(postingId), PostingSchema);

export const getParticipation = (postingId: string): Promise<Participation> =>
  get(participationPath(postingId), ParticipationSchema);

export const createApplication = (postingId: string, input: ApplicationInput): Promise<Application> =>
  post(applicationsPath(postingId), input, ApplicationSchema);

export const withdrawApplication = (postingId: string): Promise<void> => del(myApplicationPath(postingId));
