import { del, get, post } from './client';
import {
  ApplicationSchema,
  ParticipationSchema,
  type Application,
  type ApplicationInput,
  type Participation,
} from './schemas/participation';
import {
  PostingSchema,
  PostingSummarySchema,
  type NewPosting,
  type Posting,
  type PostingSummary,
} from './schemas/posting';

export const POSTINGS_PATH = '/postings';
export const postingPath = (postingId: string): string => `${POSTINGS_PATH}/${postingId}`;
export const participationPath = (postingId: string): string => `${postingPath(postingId)}/participation`;
export const applicationsPath = (postingId: string): string => `${postingPath(postingId)}/applications`;
export const myApplicationPath = (postingId: string): string => `${applicationsPath(postingId)}/mine`;

export const listPostings = (): Promise<PostingSummary[]> => get(POSTINGS_PATH, PostingSummarySchema.array());

export const createPosting = (input: NewPosting): Promise<PostingSummary> =>
  post(POSTINGS_PATH, input, PostingSummarySchema);

export const getPosting = (postingId: string): Promise<Posting> => get(postingPath(postingId), PostingSchema);

export const getParticipation = (postingId: string): Promise<Participation> =>
  get(participationPath(postingId), ParticipationSchema);

export const createApplication = (postingId: string, input: ApplicationInput): Promise<Application> =>
  post(applicationsPath(postingId), input, ApplicationSchema);

export const withdrawApplication = (postingId: string): Promise<void> => del(myApplicationPath(postingId));
