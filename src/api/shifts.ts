import { post, put } from './client';
import { ReleaseResultSchema, ShiftSchema, type ReleaseResult, type Shift } from './schemas/participation';

const shiftPath = (shiftId: string): string => `/shifts/${shiftId}`;
export const releasePath = (shiftId: string): string => `${shiftPath(shiftId)}/release`;
export const checkInPath = (shiftId: string): string => `${shiftPath(shiftId)}/check-in`;
export const latePath = (shiftId: string): string => `${shiftPath(shiftId)}/late`;

export const releaseShift = (shiftId: string): Promise<ReleaseResult> =>
  post(releasePath(shiftId), undefined, ReleaseResultSchema);

export const checkInToShift = (shiftId: string): Promise<Shift> => post(checkInPath(shiftId), undefined, ShiftSchema);

export const setShiftLate = (shiftId: string, late: boolean): Promise<Shift> =>
  put(latePath(shiftId), { late }, ShiftSchema);
