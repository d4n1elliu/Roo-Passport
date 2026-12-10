import { Card } from '../../components/ui';
import { useQrImage } from './useQrImage';

const QR_SHOWN_SIZE = 144;

/** The volunteer's own code, which an organiser scans to add them to an event's applicants. */
export function PassportQr({ name, code }: { name: string; code: string }) {
  const image = useQrImage(code);

  return (
    <Card title="Personal Passport QR">
      <div className="flex flex-wrap items-center gap-4">
        {image && (
          <img
            src={image}
            alt="Personal Passport QR code"
            width={QR_SHOWN_SIZE}
            height={QR_SHOWN_SIZE}
            className="rounded-lg border border-line bg-white"
          />
        )}
        <div className="grid gap-2">
          <p className="font-semibold">{name}</p>
          <p className="max-w-sm text-sm text-muted">
            Show this to an organiser to add your profile to their event's applicant list.
          </p>
          <p>
            <span className="block text-xs text-muted">Passport code</span>
            <code className="text-lg font-semibold tracking-wide">{code}</code>
          </p>
          {image && (
            <a
              href={image}
              download={`${code}.png`}
              className="inline-flex min-h-9 w-fit items-center rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-canvas"
            >
              Download personal QR
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}
