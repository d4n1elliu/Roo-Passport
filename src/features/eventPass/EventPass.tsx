import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Card, Pill } from '../../components/ui';

/** Pixels. Large enough for a phone camera to read from another screen. */
const QR_SIZE = 240;
/** Modules of white space around the code, which scanners need to find its edges. */
const QR_MARGIN = 3;
const QR_SHOWN_SIZE = 170;

/** The pass code as a QR image, or null while it is drawn and if it cannot be. */
function useQrImage(code: string, enabled: boolean): string | null {
  const [drawn, setDrawn] = useState<{ code: string; url: string } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    QRCode.toDataURL(code, { width: QR_SIZE, margin: QR_MARGIN })
      .then((url) => {
        if (live) setDrawn({ code, url });
      })
      .catch(() => {
        // The code is still shown as text, which the organiser can type in.
        if (live) setDrawn(null);
      });
    return () => {
      live = false;
    };
  }, [code, enabled]);

  return enabled && drawn?.code === code ? drawn.url : null;
}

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
