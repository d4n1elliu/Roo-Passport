import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { CheckInInputSchema, type CheckInInput } from '../../api/schemas/checkIn';
import { Button, Card, TextField, Toolbar } from '../../components/ui';
import { useAnnounce } from '../../shared/announcer';
import { readQr } from './readQr';
import { useQrCamera } from './useQrCamera';

/**
 * How an organiser reads a volunteer's pass: by pointing the camera at it, uploading a picture of it, or typing
 * its code. All three hand the code to `onCode`, which answers whether the pass was accepted.
 */
export function PassScanner({
  busy,
  onCode,
}: {
  /** True while an earlier code is still being checked. */
  busy: boolean;
  onCode: (code: string) => Promise<boolean>;
}) {
  const announce = useAnnounce();
  const [cameraOn, setCameraOn] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckInInput>({ resolver: zodResolver(CheckInInputSchema), defaultValues: { passCode: '' } });

  const videoRef = useQrCamera(
    cameraOn,
    (code) => {
      setCameraOn(false);
      void onCode(code);
    },
    (message) => {
      setCameraOn(false);
      announce(message);
    },
  );

  const submit = handleSubmit(async ({ passCode }) => {
    // A refused code stays in the field so it can be corrected.
    if (await onCode(passCode)) reset();
  });

  const readImage = async (change: ChangeEvent<HTMLInputElement>) => {
    const file = change.target.files?.[0];
    // Cleared so that choosing the same picture again still counts as a change.
    change.target.value = '';
    if (!file) return;
    try {
      const image = await createImageBitmap(file);
      const code = await readQr(image, image.width, image.height);
      image.close();
      if (code) await onCode(code);
      else announce('No QR code found in this image.');
    } catch {
      announce('Could not read this image. Try a PNG or type the pass code.');
    }
  };

  return (
    <Card title="Scan volunteer pass">
      <form
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
        className="flex flex-wrap items-end gap-2"
      >
        <div className="min-w-48 flex-1">
          <TextField
            label="Pass code"
            placeholder="VP-XXXXXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            error={errors.passCode?.message}
            {...register('passCode')}
          />
        </div>
        <Button type="submit" variant="primary" disabled={busy}>
          Verify pass and check in
        </Button>
      </form>

      <Toolbar className="mt-3">
        <Button
          aria-pressed={cameraOn}
          onClick={() => {
            setCameraOn(!cameraOn);
          }}
        >
          {cameraOn ? 'Stop camera' : 'Use camera'}
        </Button>
        <label className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-line bg-white px-3 text-sm font-medium hover:bg-canvas has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
          Read QR image
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(change) => {
              void readImage(change);
            }}
          />
        </label>
      </Toolbar>

      {cameraOn && (
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Camera view. Hold the QR pass in front of it."
          className="mt-3 aspect-video w-full max-w-md rounded-lg bg-ink object-cover"
        />
      )}
    </Card>
  );
}
