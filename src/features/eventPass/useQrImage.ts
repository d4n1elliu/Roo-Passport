import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** Pixels. Large enough for a phone camera to read from another screen. */
const QR_SIZE = 240;
/** Modules of white space around the code, which scanners need to find its edges. */
const QR_MARGIN = 3;

/** The code as a QR image, or null while it is drawn and if it cannot be. */
export function useQrImage(code: string, enabled = true): string | null {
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
