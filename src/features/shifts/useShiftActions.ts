import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { askToArriveLate, releaseShift, setShiftLate } from '../../api/shifts';
import { useAnnounce } from '../../shared/announcer';

/**
 * The three things a volunteer can do to their own shift. Each announces its result and refreshes the posting.
 * The announcements are made here, not by the card, because the card may be gone by the time the refresh ends.
 */
export function useShiftActions(postingId: string, shiftId: string, taskTitle: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const refreshPosting = () => queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
  const onError = (error: Error) => {
    announce(error.message);
  };

  const release = useMutation({
    mutationFn: () => releaseShift(shiftId),
    onSuccess: ({ replacedBy }) => {
      announce(
        replacedBy
          ? `You released ${taskTitle}. ${replacedBy} was offered the place automatically.`
          : `You released ${taskTitle}. Nobody eligible is waiting, so the shift is open again.`,
      );
      // A released spot also counts against the volunteer's track record.
      return Promise.all([refreshPosting(), queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics })]);
    },
    onError,
  });

  const setLate = useMutation({
    mutationFn: (late: boolean) => setShiftLate(shiftId, late),
    onSuccess: ({ late }) => {
      announce(late ? 'You flagged running late. The organiser can see it.' : 'You are back on time.');
      return refreshPosting();
    },
    onError,
  });

  const askLate = useMutation({
    mutationFn: () => askToArriveLate(shiftId),
    onSuccess: () => {
      announce('The organiser can see that you will arrive after the briefing.');
      return refreshPosting();
    },
    onError,
  });

  return { release, setLate, askLate };
}
