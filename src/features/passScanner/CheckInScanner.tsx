import { PassScanner } from './PassScanner';
import { useCheckIn } from './useCheckIn';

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
