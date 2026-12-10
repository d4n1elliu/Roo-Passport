import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { awardMissionStamp, getMission } from '../../api/demo';
import { queryKeys } from '../../api/queryKeys';
import { useAnnounce } from '../../shared/announcer';

export const useMission = () => useQuery({ queryKey: queryKeys.mission, queryFn: getMission });

/** Records the scenario's verified shift in the volunteer's Passport, then reloads Passports and standings. */
export function useMissionStamp() {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: awardMissionStamp,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myPassport }),
        queryClient.invalidateQueries({ queryKey: queryKeys.standings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myMetrics }),
      ]),
    onError: (error) => {
      announce(error.message);
    },
  });
}
