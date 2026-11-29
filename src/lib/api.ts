/**
 * FishScan history API client.
 *
 * Talks to the PHP backend in `api/` (XAMPP + MariaDB). The base URL is set
 * once in `app.json` → `expo.extra.apiBaseUrl` and must be reachable from the
 * phone, i.e. your PC's LAN address, e.g. http://192.168.1.5/FishScan/api
 * (never `localhost` — that would point at the phone itself).
 */
import Constants from 'expo-constants';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

type Extra = { apiBaseUrl?: string };

/** e.g. "http://192.168.254.105/FishScan/api" — no trailing slash. */
export const API_BASE_URL = (
  (Constants.expoConfig?.extra as Extra | undefined)?.apiBaseUrl ?? ''
).replace(/\/+$/, '');

/** One row of `scan_history`, joined with the `species` table. */
export type ScanRecord = {
  id: number;
  species_id: number;
  /** 0-9, position in labels.txt. */
  class_index: number;
  local_name: string;
  english_name: string;
  scientific_name: string;
  /** Model confidence as a percentage, 0-100. */
  confidence: number;
  top_predictions: { index: number; probability: number }[] | null;
  image_url: string | null;
  note: string | null;
  status: 'active' | 'archived';
  archived_at: string | null;
  /** "YYYY-MM-DD HH:MM:SS" in the server's local time. */
  created_at: string;
  updated_at: string;
};

export type HistoryStatus = 'active' | 'archived' | 'all';

type Envelope<T> = {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
};

/** Width of the thumbnail uploaded with each scan (aspect ratio preserved). */
const THUMBNAIL_WIDTH = 640;

function endpoint(path: string): string {
  if (!API_BASE_URL) {
    throw new Error('API URL is not set — add expo.extra.apiBaseUrl to app.json.');
  }
  return `${API_BASE_URL}/${path}`;
}

function queryString(params: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.join('&');
}

/** Human-readable message for anything thrown by fetch/the API. */
export function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

/** Perform a request and unwrap the { success, data } envelope. */
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(endpoint(path), {
    ...init,
    headers: { Accept: 'application/json', ...(init.headers ?? {}) },
  });

  let body: Envelope<T> | null = null;
  try {
    body = (await response.json()) as Envelope<T>;
  } catch {
    // Non-JSON response (PHP fatal error page, 404 from Apache, ...) — handled below.
  }

  if (!response.ok || !body || body.success !== true) {
    throw new Error(body?.error ?? `Request failed (HTTP ${response.status}).`);
  }
  return body.data as T;
}

/* ------------------------------------------------------------------ CREATE */

export type NewScan = {
  /** 0-9, position in labels.txt. */
  classIndex: number;
  /** Model confidence as a probability, 0-1 (sent to the server as a percent). */
  probability: number;
  ranked: { index: number; probability: number }[];
  /** Base64 JPEG produced during classification — no re-opening of the photo file. */
  thumbnailBase64?: string;
  /** Local photo URI (only used when no base64 thumbnail is available). */
  imageUri?: string;
  note?: string;
};

/**
 * Shrink the photo before uploading it — the camera original can be several MB,
 * a 640 px JPEG at quality 0.7 is usually well under 100 KB.
 *
 * `maxWidth` makes Expo decode a downsampled copy instead of the full camera
 * resolution — important on Android, where a second full-size decode can fail
 * with "Loading bitmap failed" once the model is also in memory.
 */
export async function makeThumbnail(uri: string): Promise<string> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: 1280 });
  context.resize({ width: THUMBNAIL_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7 });
  return saved.uri;
}

/**
 * Shrink the photo and store the scan (species, confidence, image) in the
 * database. If the thumbnail cannot be produced we try the original photo,
 * and if that also fails we still save the record — just without an image.
 */
export async function saveScanToHistory(scan: NewScan): Promise<ScanRecord> {
  // Preferred path: the JPEG was already decoded during classification, so no
  // second read of the camera cache file is needed.
  if (scan.thumbnailBase64) {
    try {
      return await createScan({ ...scan, imageUri: undefined });
    } catch {
      // Fall back to the file-based path below.
    }
  }

  let imageUri: string | undefined;
  try {
    imageUri = await makeThumbnail(scan.imageUri ?? '');
  } catch {
    imageUri = scan.imageUri;
  }

  try {
    return await createScan({ ...scan, thumbnailBase64: undefined, imageUri });
  } catch (error) {
    if (!imageUri) throw error;
    // Last resort: still record the scan, just without the photo.
    return createScan({ ...scan, thumbnailBase64: undefined, imageUri: undefined });
  }
}

export async function createScan(scan: NewScan): Promise<ScanRecord> {
  const form = new FormData();
  form.append('fish_index', String(scan.classIndex));
  form.append('confidence', (scan.probability * 100).toFixed(2));
  form.append('top_predictions', JSON.stringify(scan.ranked.slice(0, 5)));
  if (scan.note) form.append('note', scan.note);
  if (scan.thumbnailBase64) {
    // The PHP API accepts a plain base64 JPEG in this field.
    form.append('image_base64', scan.thumbnailBase64);
  } else if (scan.imageUri) {
    // React Native's FormData accepts { uri, name, type } for local files.
    form.append('image', {
      uri: scan.imageUri,
      name: 'scan.jpg',
      type: 'image/jpeg',
    } as unknown as Blob);
  }

  return request<ScanRecord>('history.php', { method: 'POST', body: form });
}

/* -------------------------------------------------------------------- READ */

export async function fetchHistory(
  status: HistoryStatus = 'active',
  options: { search?: string; limit?: number } = {},
): Promise<{ items: ScanRecord[]; total: number }> {
  const query = queryString({
    status,
    search: options.search,
    limit: options.limit ?? 200,
  });
  return request<{ items: ScanRecord[]; total: number }>(`history.php?${query}`);
}

export async function fetchScan(id: number): Promise<ScanRecord> {
  return request<ScanRecord>(`history.php?id=${id}`);
}

/* ------------------------------------------------------------------ UPDATE */

export type ScanUpdate = {
  /** Free text; an empty string clears the note. */
  note?: string;
  /** Reassign the record to another species (corrects a wrong prediction). */
  classIndex?: number;
  confidence?: number;
};

export async function updateScan(id: number, update: ScanUpdate): Promise<ScanRecord> {
  const body: Record<string, unknown> = {};
  if (update.note !== undefined) body.note = update.note;
  if (update.classIndex !== undefined) body.fish_index = update.classIndex;
  if (update.confidence !== undefined) body.confidence = update.confidence * 100;

  return request<ScanRecord>(`history.php?id=${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

/* -------------------------------------------------- ARCHIVE (soft delete) */

export async function archiveScan(id: number): Promise<ScanRecord> {
  return request<ScanRecord>(`history.php?action=archive&id=${id}`, { method: 'POST' });
}

export async function restoreScan(id: number): Promise<ScanRecord> {
  return request<ScanRecord>(`history.php?action=restore&id=${id}`, { method: 'POST' });
}

/* ------------------------------------------------------------------ DELETE */

/** Permanent delete — removes the row *and* the stored image. */
export async function deleteScan(id: number): Promise<{ id: number }> {
  return request<{ id: number }>(`history.php?id=${id}`, { method: 'DELETE' });
}

/* ------------------------------------------------------------------- misc */

/** Quick reachability check used by the History screen's error state. */
export async function pingHistoryApi(): Promise<boolean> {
  try {
    await fetchHistory('active', { limit: 1 });
    return true;
  } catch {
    return false;
  }
}
