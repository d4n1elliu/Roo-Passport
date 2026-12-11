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
    onSuccess: ({ replacedBy, pointsDeducted }) => {
      const handedOn = replacedBy
        ? `${replacedBy} was offered the place automatically.`
        : 'Nobody eligible is waiting, so the shift is open again.';
      const cost = pointsDeducted > 0 ? ` ${pointsDeducted} points were deducted for the short notice.` : '';
      announce(`You released ${taskTitle}. ${handedOn}${cost}`);
      // A released spot also counts against the volunteer's track record, and a late one against their points.
      return Promise.all([
        refreshPosting(),
        queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myPassport }),
      ]);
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
