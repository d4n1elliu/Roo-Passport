/** Packs a value into Base64 that is safe in a URL path: no "+", "/" or padding. */
export function encodeForUrl(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Unpacks a value made by encodeForUrl. Throws when the code is not one. */
export function decodeFromUrl(code: string): unknown {
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0))));
}
