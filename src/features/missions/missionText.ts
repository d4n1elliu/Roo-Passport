import type { Tone } from '../../components/ui';
import type { MissionState } from './missionSteps';

export const PHASE_LABEL: Record<MissionState['phase'], string> = {
  ready: 'Confirmed',
  vacant: 'Vacant',
  offered: 'Offer sent',
  briefing: 'Awaiting briefing',
  confirmed: 'Confirmed',
  late: 'Late availability',
  arrived: 'Checked in',
  verified: 'Verified',
};

const UNSETTLED: MissionState['phase'][] = ['vacant', 'offered', 'briefing', 'late'];

export const phaseTone = (phase: MissionState['phase']): Tone => (UNSETTLED.includes(phase) ? 'pending' : 'success');

export const retriesText = (retries: number): string => `${retries} ${retries === 1 ? 'retry' : 'retries'}`;
