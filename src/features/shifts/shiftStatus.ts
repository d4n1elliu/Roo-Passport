import type { ShiftStatus } from '../../api/schemas/participation';
import type { Tone } from '../../components/ui';

export const SHIFT_STATUS: Record<ShiftStatus, { label: string; tone: Tone }> = {
  offered: { label: 'Offered', tone: 'pending' },
  confirmed: { label: 'Confirmed', tone: 'success' },
  'checked-in': { label: 'Checked in', tone: 'success' },
  verified: { label: 'Verified', tone: 'success' },
};
