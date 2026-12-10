import { get, post, put } from './client';
import { postingPath } from './postings';
import { CheckInResultSchema, type CheckInInput } from './schemas/checkIn';
import { IntakePreviewSchema, IntakeResultSchema, type IntakeInput } from './schemas/intake';
import { EventMetricsSchema } from './schemas/eventMetrics';
import {
  LeaderboardSchema,
  OfferSchema,
  RosterSchema,
  SuggestedOffersSchema,
  type OfferInput,
} from './schemas/selection';
import { WeightsSchema, type Weights } from './schemas/weights';

export const SCORE_AGAINST_PARAM = 'scoreAgainst';

export const rosterPath = (postingId: string): string => `${postingPath(postingId)}/roster`;
export const weightsPath = (postingId: string): string => `${postingPath(postingId)}/weights`;
export const leaderboardPath = (postingId: string): string => `${postingPath(postingId)}/leaderboard`;
export const eventMetricsPath = (postingId: string): string => `${postingPath(postingId)}/metrics`;
export const offersPath = (postingId: string): string => `${postingPath(postingId)}/offers`;
export const checkInsPath = (postingId: string): string => `${postingPath(postingId)}/check-ins`;
export const suggestedOffersPath = (postingId: string): string => `${offersPath(postingId)}/suggested`;

export const getRoster = (postingId: string) => get(rosterPath(postingId), RosterSchema);

export const getEventMetrics = (postingId: string) => get(eventMetricsPath(postingId), EventMetricsSchema);

export const getWeights = (postingId: string) => get(weightsPath(postingId), WeightsSchema);

export const saveWeights = (postingId: string, weights: Weights) => put(weightsPath(postingId), weights, WeightsSchema);

/** Scores every applicant against one task, or against the task each of them chose when none is given. */
export function getLeaderboard(postingId: string, scoreAgainst: string | null) {
  const query = scoreAgainst === null ? '' : `?${new URLSearchParams({ [SCORE_AGAINST_PARAM]: scoreAgainst })}`;
  return get(`${leaderboardPath(postingId)}${query}`, LeaderboardSchema);
}

export const createOffer = (postingId: string, input: OfferInput) => post(offersPath(postingId), input, OfferSchema);

export const sendSuggestedOffers = (postingId: string) =>
  post(suggestedOffersPath(postingId), undefined, SuggestedOffersSchema);

export const intakePath = (postingId: string): string => `${postingPath(postingId)}/intake`;

export const lookUpPassport = (postingId: string, passportCode: string) =>
  get(`${intakePath(postingId)}/${encodeURIComponent(passportCode.trim().toUpperCase())}`, IntakePreviewSchema);

export const addScannedApplicant = (postingId: string, input: IntakeInput) =>
  post(intakePath(postingId), input, IntakeResultSchema);

export const checkInByPass = (postingId: string, input: CheckInInput) =>
  post(checkInsPath(postingId), input, CheckInResultSchema);
