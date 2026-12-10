import { PassScanner } from './PassScanner';
import { useCheckIn } from './useCheckIn';

/** The pass scanner on a posting's roster: an accepted pass checks its volunteer in. */
export function CheckInScanner({ postingId }: { postingId: string }) {
  const checkIn = useCheckIn(postingId);

  return (
    <PassScanner
      busy={checkIn.isPending}
      onCode={(code) =>
        checkIn.mutateAsync(code).then(
          () => true,
          () => false,
        )
      }
    />
  );
}
