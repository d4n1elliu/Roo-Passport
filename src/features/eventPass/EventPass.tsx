import { Card, Pill } from '../../components/ui';
import { useQrImage } from './useQrImage';

const QR_SHOWN_SIZE = 170;

/** What the volunteer shows at the door: a QR code and the same code as text. After check-in it is a receipt. */
export function EventPass({
  volunteerName,
  taskTitle,
  eventName,
  code,
  checkedIn,
}: {
  volunteerName: string;
  taskTitle: string;
  eventName: string;
  code: string;
  checkedIn: boolean;
}) {
  const image = useQrImage(code, !checkedIn);

  return (
    <Card
      title="Volunteer event pass"
      aside={<Pill tone={checkedIn ? 'success' : 'accent'}>{checkedIn ? 'Checked in' : 'Demo pass'}</Pill>}
    >
      <h3 className="font-semibold">{eventName}</h3>
      <p className="text-sm text-muted">
        {volunteerName} · {taskTitle}
      </p>

      {checkedIn ? (
        <p className="mt-3">Check-in recorded. Keep this as your event receipt.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {image && (
            <img
              src={image}
              alt="QR code for organiser check-in"
              width={QR_SHOWN_SIZE}
              height={QR_SHOWN_SIZE}
              className="rounded-lg border border-line bg-white"
            />
          )}
          <div className="grid gap-2">
            <p>
              <span className="block text-xs text-muted">Pass code</span>
              <code className="text-lg font-semibold tracking-wide">{code}</code>
            </p>
            {image && (
              <a
                href={image}
                download={`${code}.png`}
                className="inline-flex min-h-9 w-fit items-center rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-canvas"
              >
                Download QR
              </a>
            )}
            <p className="max-w-xs text-xs text-muted">Show the QR code to the organiser, or read out the pass code.</p>
          </div>
        </div>
      )}
    </Card>
  );
}
