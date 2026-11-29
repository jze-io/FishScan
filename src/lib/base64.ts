/**
 * Minimal, dependency-free base64 → bytes decoder.
 *
 * `atob`/`Buffer` are not guaranteed to exist in the React Native runtime, and
 * the payload here is always a small (224×224) JPEG, so decoding by hand is
 * both safe and cheap.
 */

const CHAR_A = 65; // 'A'
const CHAR_Z = 90; // 'Z'
const CHAR_a = 97; // 'a'
const CHAR_z = 122; // 'z'
const CHAR_0 = 48; // '0'
const CHAR_9 = 57; // '9'
const CHAR_PLUS = 43; // '+'
const CHAR_SLASH = 47; // '/'

function sextet(code: number): number {
  if (code >= CHAR_A && code <= CHAR_Z) return code - CHAR_A;
  if (code >= CHAR_a && code <= CHAR_z) return code - CHAR_a + 26;
  if (code >= CHAR_0 && code <= CHAR_9) return code - CHAR_0 + 52;
  if (code === CHAR_PLUS) return 62;
  if (code === CHAR_SLASH) return 63;
  return 0;
}

/** Decode a base64 string into raw bytes. */
export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLength = (clean.length / 4) * 3 - padding;
  const out = new Uint8Array(byteLength);

  let offset = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = sextet(clean.charCodeAt(i));
    const b = sextet(clean.charCodeAt(i + 1));
    const c = sextet(clean.charCodeAt(i + 2));
    const d = sextet(clean.charCodeAt(i + 3));

    if (offset < byteLength) out[offset++] = (a << 2) | (b >> 4);
    if (offset < byteLength) out[offset++] = ((b & 0x0f) << 4) | (c >> 2);
    if (offset < byteLength) out[offset++] = ((c & 0x03) << 6) | d;
  }

  return out;
}
