/** Pixels. Larger pictures are scaled down to this before decoding, which keeps a camera frame quick to read. */
const MAX_SIDE = 960;

/** The text of the QR code in a picture or video frame, or null when there is none to read. */
export async function readQr(source: CanvasImageSource, width: number, height: number): Promise<string | null> {
  // Loaded on first use, so only organisers who scan download the decoder.
  const { default: decodeQr } = await import('jsqr');
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  return decodeQr(frame.data, frame.width, frame.height)?.data ?? null;
}
