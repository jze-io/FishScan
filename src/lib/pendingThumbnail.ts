/**
 * In-memory hand-off between the scan screen and the result screen.
 *
 * The thumbnail is produced while the camera photo is still being decoded for
 * inference. Keeping it in a module variable avoids putting ~40 KB of base64 in
 * the router params and, more importantly, avoids re-opening the camera cache
 * file from the result screen (which fails on some Android devices).
 */
let pending: string | undefined;

export function setPendingThumbnail(base64: string | undefined): void {
  pending = base64 && base64.length > 0 ? base64 : undefined;
}

/** Read without consuming — the result screen also needs it for the preview. */
export function getPendingThumbnail(): string | undefined {
  return pending;
}

/** Read and clear — a scan is consumed at most once. */
export function takePendingThumbnail(): string | undefined {
  const value = pending;
  pending = undefined;
  return value;
}
