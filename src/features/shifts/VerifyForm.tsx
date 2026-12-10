import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { queryKeys } from '../../api/queryKeys';
import { VerificationInputSchema, type RosterShift, type VerificationInput } from '../../api/schemas/selection';
import { verifyShift } from '../../api/shifts';
import { Button, Option, Toolbar } from '../../components/ui';
import { POINTS, pointsFor } from '../../rules/points';
import { useAnnounce } from '../../shared/announcer';

/** The organiser's sign-off on a checked-in shift. Verifying is what puts points in the volunteer's Passport. */
export function VerifyForm({
  postingId,
  shift,
  taskTitle,
}: {
  postingId: string;
  shift: RosterShift;
  taskTitle: string;
}) {
  const queryClient = useQueryClient();
  const announce = useAnnounce();
  const { register, handleSubmit, control } = useForm<VerificationInput>({
    resolver: zodResolver(VerificationInputSchema),
    // A volunteer who flagged running late starts unticked, and the organiser can still tick it.
    defaultValues: { onTime: !shift.late, mentored: false, feedback: false },
  });
  const ticked = useWatch({ control });
  const preview = pointsFor({
    onTime: ticked.onTime ?? false,
    mentored: ticked.mentored ?? false,
    feedback: ticked.feedback ?? false,
  });

  const verify = useMutation({
    mutationFn: (input: VerificationInput) => verifyShift(shift.id, input),
    onSuccess: ({ pointsAwarded }) => {
      announce(
        `${shift.volunteerName}'s ${taskTitle} shift verified: +${pointsAwarded} points added to their Passport.`,
      );
      return queryClient.invalidateQueries({ queryKey: queryKeys.posting(postingId) });
    },
    onError: (error) => {
      announce(error.message);
    },
  });

  const submit = handleSubmit((input) => {
    verify.mutate(input);
  });

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-3 grid gap-2">
      <fieldset className="grid gap-2 sm:grid-cols-3">
        <legend className="mb-2 text-xs font-semibold text-muted">
          Verify {shift.volunteerName}'s shift (+{POINTS.completion} for completing it)
        </legend>
        <Option label="On time" hint={`+${POINTS.onTime}`} {...register('onTime')} />
        <Option label="Helped a newcomer" hint={`+${POINTS.mentored}`} {...register('mentored')} />
        <Option label="Positive feedback" hint={`+${POINTS.feedback}`} {...register('feedback')} />
      </fieldset>
      <Toolbar>
        <Button type="submit" variant="primary" disabled={verify.isPending}>
          Verify shift · +{preview} points
        </Button>
      </Toolbar>
    </form>
  );
}
