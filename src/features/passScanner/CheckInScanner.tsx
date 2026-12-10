import { PASSPORT_CODE_PREFIX } from '../../api/schemas/intake';
import { IntakeForm } from './IntakeForm';
import { PassScanner } from './PassScanner';
import { useCheckIn } from './useCheckIn';
import { usePassportLookup } from './useIntake';

/**
 * The scanner on a posting's roster. An event pass checks its volunteer in. A personal Passport code instead shows
 * that volunteer's profile, so the organiser can add them to the applicants.
 */
export function CheckInScanner({ postingId, eventName }: { postingId: string; eventName: string }) {
  const checkIn = useCheckIn(postingId);
  const lookup = usePassportLookup(postingId);

  const accepted = (request: Promise<unknown>): Promise<boolean> =>
    request.then(
      () => true,
      () => false,
    );

  return (
    <>
      <PassScanner
        busy={checkIn.isPending || lookup.isPending}
        onCode={(code) => {
          lookup.reset();
          return accepted(
            code.trim().toUpperCase().startsWith(PASSPORT_CODE_PREFIX)
              ? lookup.mutateAsync(code)
              : checkIn.mutateAsync(code),
          );
        }}
      />
      {lookup.data && (
        <IntakeForm
          key={lookup.data.passportCode}
          postingId={postingId}
          eventName={eventName}
          preview={lookup.data}
          onClose={lookup.reset}
        />
      )}
    </>
  );
}
