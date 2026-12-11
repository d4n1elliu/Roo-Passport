import { del, get, post } from './client';
import { MissionSchema, MissionStampResultSchema, type MissionStampInput } from './schemas/mission';

export const DEMO_DATA_PATH = '/demo/data';
export const MISSION_PATH = '/demo/mission';
export const MISSION_STAMPS_PATH = '/demo/mission/stamps';

/** Discards everything changed since the demo started. Demo and development servers only. */
export const resetDemoData = (): Promise<void> => del(DEMO_DATA_PATH);

export const getMission = () => get(MISSION_PATH, MissionSchema);

/** Records the scenario's verified shift as an event stamp in a volunteer's Passport. Counted once per volunteer. */
export const awardMissionStamp = (input: MissionStampInput) =>
  post(MISSION_STAMPS_PATH, input, MissionStampResultSchema);
