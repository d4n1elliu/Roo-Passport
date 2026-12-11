import { get, post, put } from './client';
import { BriefingSchema } from './schemas/briefing';
import {
  LateArrivalResultSchema,
  RemovalResultSchema,
  ReleaseResultSchema,
  ShiftSchema,
  type LateArrivalDecision,
  type RemovalReason,
  type ReleaseResult,
  type Shift,
} from './schemas/participation';
import { VerificationSchema, type VerificationInput } from './schemas/selection';

const shiftPath = (shiftId: string): string => `/shifts/${shiftId}`;
export const releasePath = (shiftId: string): string => `${shiftPath(shiftId)}/release`;
export const latePath = (shiftId: string): string => `${shiftPath(shiftId)}/late`;
export const lateArrivalPath = (shiftId: string): string => `${shiftPath(shiftId)}/late-arrival`;
export const lateArrivalDecisionPath = (shiftId: string): string => `${lateArrivalPath(shiftId)}/decision`;
export const removalPath = (shiftId: string): string => `${shiftPath(shiftId)}/removal`;
export const briefingPath = (shiftId: string): string => `${shiftPath(shiftId)}/briefing`;
export const verificationPath = (shiftId: string): string => `${shiftPath(shiftId)}/verification`;

export const releaseShift = (shiftId: string): Promise<ReleaseResult> =>
  post(releasePath(shiftId), undefined, ReleaseResultSchema);

export const setShiftLate = (shiftId: string, late: boolean): Promise<Shift> =>
  put(latePath(shiftId), { late }, ShiftSchema);

/** The volunteer's answer to an offer when they can only arrive after the briefing. The organiser then decides. */
export const askToArriveLate = (shiftId: string): Promise<Shift> =>
  post(lateArrivalPath(shiftId), undefined, ShiftSchema);

export const decideLateArrival = (shiftId: string, decision: LateArrivalDecision) =>
  put(lateArrivalDecisionPath(shiftId), { decision }, LateArrivalResultSchema);

/** Takes a volunteer off their shift and offers the place to the next eligible applicant. Organisers only. */
export const removeFromShift = (shiftId: string, reason: RemovalReason) =>
  post(removalPath(shiftId), { reason }, RemovalResultSchema);

export const getBriefing = (shiftId: string) => get(briefingPath(shiftId), BriefingSchema);

/** Records the briefing result, which confirms the shift. */
export const completeBriefing = (shiftId: string, score: number): Promise<Shift> =>
  post(briefingPath(shiftId), { score }, ShiftSchema);

export const verifyShift = (shiftId: string, input: VerificationInput) =>
  post(verificationPath(shiftId), input, VerificationSchema);
