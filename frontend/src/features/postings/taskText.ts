import type { Gate, PostingTask } from '../../api/schemas/posting';

/** Who each gate lets in, in the words shown to volunteers and organisers. */
export const GATE_TEXT: Record<Gate, string> = {
  open: 'Open to all volunteers',
  'first-timer': 'Reserved for first-time volunteers',
  'lead-experience': 'Needs lead experience',
};

/** What a posting's options mean for a volunteer deciding whether to apply. Empty when neither is on. */
export const optionNotes = (posting: { prioritiseFirstTimers: boolean; mlaiMembersOnly: boolean }): string[] => [
  ...(posting.mlaiMembersOnly ? ['Only MLAI community members can apply.'] : []),
  ...(posting.prioritiseFirstTimers ? ['First-time volunteers are offered places before everyone else.'] : []),
];

/** A full task still takes applications, as a waitlist. */
export const isFull = (task: Pick<PostingTask, 'seats' | 'seatsFilled'>): boolean => task.seatsFilled >= task.seats;
