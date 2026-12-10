import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import type { LateArrivalDecision, RemovalReason } from '../../api/schemas/participation';
import type { OfferInput } from '../../api/schemas/selection';
import type { Weights } from '../../api/schemas/weights';
import {
  createOffer,
  getLeaderboard,
  getRoster,
  getWeights,
  saveWeights,
  sendSuggestedOffers,
} from '../../api/selection';
import { decideLateArrival, removeFromShift } from '../../api/shifts';
import { DEFAULT_WEIGHTS } from '../../rules/scoring';
import { useAnnounce } from '../../shared/announcer';

export const useRoster = (postingId: string) =>
  useQuery({ queryKey: queryKeys.roster(postingId), queryFn: () => getRoster(postingId) });

export const useWeights = (postingId: string) =>
  useQuery({ queryKey: queryKeys.weights(postingId), queryFn: () => getWeights(postingId) });

/** Keeps the last ranking on screen while a re-scored one loads, so the list does not blink away. */
export const useLeaderboard = (postingId: string, scoreAgainst: string | null) =>
  useQuery({
    queryKey: queryKeys.leaderboard(postingId, scoreAgainst),
    queryFn: () => getLeaderboard(postingId, scoreAgainst),
    placeholderData: keepPreviousData,
  });

export function useOffer(postingId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });

  return useMutation({
    mutationFn: (input: OfferInput) => createOffer(postingId, input),
    onSuccess: ({ taskTitle, volunteerName, score }) => {
      announce(`${taskTitle} offered to ${volunteerName} (${score}/100 match).`);
      return refresh();
    },
    // A refusal usually means the roster moved on, so it is refreshed as well as explained.
    onError: (error) => {
      announce(error.message);
      return refresh();
    },
  });
}

export function useLateArrivalDecision(postingId: string, shiftId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });

  return useMutation({
    mutationFn: (decision: LateArrivalDecision) => decideLateArrival(shiftId, decision),
    onSuccess: ({ volunteerName, replacedBy }) => {
      announce(
        replacedBy
          ? `${volunteerName}'s place was offered to ${replacedBy}.`
          : `You will wait for ${volunteerName}. Their place stays unfilled until they check in.`,
      );
      return refresh();
    },
    onError: (error) => {
      announce(error.message);
      return refresh();
    },
  });
}

const REMOVAL_TEXT: Record<RemovalReason, (volunteerName: string) => string> = {
  'incomplete-briefing': (name) => `${name}'s briefing was incomplete, so their shift was released.`,
  'no-show': (name) => `No-show recorded for ${name}.`,
};

/** Takes a volunteer off a shift, for an unfinished briefing or a no-show, and reopens the place. */
export function useRemoveFromShift(postingId: string, shiftId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });

  return useMutation({
    mutationFn: (reason: RemovalReason) => removeFromShift(shiftId, reason),
    onSuccess: ({ volunteerName, replacedBy }, reason) => {
      const next = replacedBy
        ? `${replacedBy} was offered the place.`
        : 'Nobody eligible is waiting, so the shift is open again.';
      announce(`${REMOVAL_TEXT[reason](volunteerName)} ${next}`);
      return refresh();
    },
    onError: (error) => {
      announce(error.message);
      return refresh();
    },
  });
}

/** Offers every open task to its top-ranked eligible applicant. */
export function useSuggestedOffers(postingId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();

  return useMutation({
    mutationFn: () => sendSuggestedOffers(postingId),
    onSuccess: ({ offers }) => {
      const sent = offers.map((offer) => `${offer.taskTitle} to ${offer.volunteerName}`);
      announce(sent.length ? `Offers sent: ${sent.join(', ')}.` : 'No open shift has an eligible applicant yet.');
      return queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
    },
    onError: (error) => {
      announce(error.message);
    },
  });
}

interface WeightChange {
  /** Only the criteria being changed. */
  change: Partial<Weights>;
  /** Announced once the change is saved. */
  message: string;
}

/**
 * Changes some of a posting's weights. The sliders show the new values at once and the rankings follow when the
 * save lands. Each change is applied to the latest known weights, so two quick changes do not undo each other.
 */
export function useChangeWeights(postingId: string) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const key = queryKeys.weights(postingId);
  const merged = (change: Partial<Weights>): Weights => ({
    ...DEFAULT_WEIGHTS,
    ...queryClient.getQueryData<Weights>(key),
    ...change,
  });

  return useMutation({
    mutationFn: ({ change }: WeightChange) => saveWeights(postingId, merged(change)),
    onMutate: ({ change }) => {
      void queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData(key, merged(change));
    },
    onSuccess: (_saved, { message }) => {
      announce(message);
    },
    onError: (error) => {
      announce(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) }),
  });
}
