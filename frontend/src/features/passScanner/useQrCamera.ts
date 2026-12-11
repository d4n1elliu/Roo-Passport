import { useEffect, useEffectEvent, useRef } from 'react';
import { readQr } from './readQr';

const SCAN_EVERY_MS = 230;

/**
 * While active, shows the device camera in the returned video element and looks for a QR code in it. Reports the
 * first code it reads, or why it could not, once. The caller turns it off after either.
 */
export function useQrCamera(active: boolean, onCode: (code: string) => void, onFail: (message: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const found = useEffectEvent(onCode);
  const failed = useEffectEvent(onFail);

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ended = false;
    const isOver = () => ended;

    const scan = async () => {
      const video = videoRef.current;
      if (isOver() || !video) return;
      try {
        const code = video.videoWidth ? await readQr(video, video.videoWidth, video.videoHeight) : null;
        if (isOver()) return;
        if (code) {
          found(code);
          return;
        }
        timer = setTimeout(() => {
          void scan();
        }, SCAN_EVERY_MS);
      } catch {
        if (!isOver()) failed('The camera could not read a QR code. Try an image or type the pass code.');
      }
    };

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const video = videoRef.current;
        if (isOver() || !video) {
          stopCamera(stream);
          return;
        }
        video.srcObject = stream;
        await video.play();
        void scan();
      } catch {
        if (!isOver()) failed('The camera is not available. Upload the QR image or type the pass code.');
      }
    };

    void start();
    return () => {
      ended = true;
      clearTimeout(timer);
      if (stream) stopCamera(stream);
    };
  }, [active]);

  return videoRef;
}

function stopCamera(stream: MediaStream): void {
  stream.getTracks().forEach((track) => {
    track.stop();
  });
}
